import Faculty from '../schema/faculty.schema.js';
import genAI from '../config/gemini.config.js';

const MODEL = 'gemini-3.5-flash-lite';
const RIASEC_DIMENSIONS = ['REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL'];
const SCORE_DIMENSIONS = [
    ...RIASEC_DIMENSIONS,
    'ACADEMIC_STRENGTH',
    'PERSONAL_VALUES',
    'PREFERENCES',
];
const CONFIDENCE_LEVELS = ['LOW', 'MEDIUM', 'HIGH'];
const EVIDENCE_STATUSES = ['SUFFICIENT', 'LIMITED', 'INSUFFICIENT'];

const normalizeName = (value) => value.trim().toLocaleLowerCase();
const idOf = (value) => (value?._id || value)?.toString();
const questionIdOf = (value) => idOf(value)?.trim().toLocaleLowerCase() || '';

const ANALYSIS_RESPONSE_SCHEMA = {
    type: 'object',
    properties: {
        analysis: { type: 'string' },
        scores: {
            type: 'array',
            minItems: SCORE_DIMENSIONS.length,
            maxItems: SCORE_DIMENSIONS.length,
            items: {
                type: 'object',
                properties: {
                    dimension: { type: 'string', enum: SCORE_DIMENSIONS },
                    score: { type: 'number', minimum: 0, maximum: 100 },
                    questionId: { type: 'string' },
                    exactQuote: { type: 'string' },
                    interpretation: { type: 'string' },
                    confidence: { type: 'string', enum: CONFIDENCE_LEVELS },
                    evidenceStatus: { type: 'string', enum: EVIDENCE_STATUSES },
                },
                required: [
                    'dimension', 'score', 'questionId', 'exactQuote', 'interpretation',
                    'confidence', 'evidenceStatus',
                ],
                additionalProperties: false,
            },
        },
        facultyRecommendations: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    facultyId: { type: 'string' },
                    reason: { type: 'string' },
                },
                required: ['facultyId', 'reason'],
                additionalProperties: false,
            },
        },
    },
    required: ['analysis', 'scores', 'facultyRecommendations'],
    additionalProperties: false,
};

function answerDetails(assessmentResult, studentId, questions) {
    if (!assessmentResult || !studentId || questionIdOf(assessmentResult.student) !== questionIdOf(studentId)) {
        throw new EvidenceGroundingError('Assessment answers do not belong to the authenticated student.');
    }

    const answers = assessmentResult.answers || [];
    const snapshotQuestionIds = new Set(
        (assessmentResult.questionSnapshot || []).map((snapshot) => questionIdOf(snapshot.question)).filter(Boolean),
    );
    const attemptQuestionIds = snapshotQuestionIds.size
        ? snapshotQuestionIds
        : new Set(answers.map((answer) => questionIdOf(answer.question)).filter(Boolean));
    const questionMap = new Map(
        questions.map((question) => [questionIdOf(question._id), question]),
    );

    return answers.map((answer) => {
        const questionId = questionIdOf(answer.question);
        const question = questionMap.get(questionId);
        if (!questionId || !attemptQuestionIds.has(questionId) || !question) {
            throw new EvidenceGroundingError('A submitted answer is not linked to a question in this assessment attempt.');
        }
        if (
            assessmentResult.assessment && question.assessment &&
            questionIdOf(assessmentResult.assessment) !== questionIdOf(question.assessment)
        ) {
            throw new EvidenceGroundingError('A submitted answer references a question outside this assessment attempt.');
        }

        return {
            questionId,
            section: question.category,
            riasecDimension: question.riasecDimension || null,
            questionType: question.questionType,
            question: question.question,
            selectedAnswers: (question.options || [])
                .filter((option) => (answer.selectedOptions || []).includes(option.value))
                .map((option) => option.label),
            writtenAnswer: typeof answer.textAnswer === 'string' ? answer.textAnswer.trim() : '',
        };
    });
}

async function availableFacultyGroups() {
    const faculties = await Faculty.find({ status: 'ACTIVE' })
        .select('name description department')
        .populate({
            path: 'department',
            match: { status: 'ACTIVE' },
            select: 'name university',
            populate: {
                path: 'university',
                match: {
                    status: 'ACTIVE',
                    'location.country': /^somaliland$/i,
                },
                select: 'name location logo website description',
            },
        });

    const groups = new Map();
    for (const faculty of faculties) {
        const department = faculty.department;
        const university = department?.university;
        if (!department || !university) continue;

        const key = normalizeName(faculty.name);
        const offering = {
            faculty: faculty._id,
            facultyName: faculty.name,
            facultyDescription: faculty.description,
            department: department.name,
            university: {
                name: university.name,
                location: university.location,
                website: university.website,
                description: university.description,
                logo: university.logo,
            },
        };

        if (!groups.has(key)) {
            groups.set(key, {
                facultyId: faculty._id.toString(),
                name: faculty.name,
                description: faculty.description,
                offerings: [],
                offeringIds: [],
            });
        }
        const group = groups.get(key);
        group.offerings.push(offering);
        group.offeringIds.push(faculty._id);
    }
    return [...groups.values()];
}

function parseResponse(responseText) {
    const start = responseText.indexOf('{');
    const end = responseText.lastIndexOf('}');
    if (start < 0 || end < start) throw new Error('AI returned an invalid assessment analysis.');

    let response;
    try {
        response = JSON.parse(responseText.slice(start, end + 1));
    } catch {
        throw new Error('AI returned an invalid assessment analysis.');
    }
    if (typeof response.analysis !== 'string' || !response.analysis.trim() || !Array.isArray(response.facultyRecommendations)) {
        throw new Error('AI returned an incomplete assessment analysis.');
    }
    return response;
}

function evidenceTokens(value) {
    return [...String(value || '').matchAll(/[\p{L}\p{M}\p{N}]+/gu)]
        .map((match) => ({
            value: match[0].normalize('NFKC').toLocaleLowerCase(),
            index: match.index,
            length: match[0].length,
        }));
}

// Return the exact excerpt from the student's answer when Gemini's citation
// differs only in casing, whitespace, or punctuation. Words are never
// substituted, so paraphrases cannot pass as quotations.
function exactAnswerExcerpt(source, candidate) {
    const sourceTokens = evidenceTokens(source);
    const candidateTokens = evidenceTokens(candidate);
    if (candidateTokens.length === 0 || candidateTokens.length > sourceTokens.length) return null;

    for (let start = 0; start <= sourceTokens.length - candidateTokens.length; start += 1) {
        const matches = candidateTokens.every((token, offset) => token.value === sourceTokens[start + offset].value);
        if (!matches) continue;

        const first = sourceTokens[start];
        const last = sourceTokens[start + candidateTokens.length - 1];
        return source.slice(first.index, last.index + last.length);
    }
    return null;
}

class EvidenceGroundingError extends Error {}

export function aggregateAssessmentScores(scoreDetails) {
    const scoreOf = (key) => Number(scoreDetails?.[key]?.score ?? 50);
    const riasecScores = Object.fromEntries(RIASEC_DIMENSIONS.map((key) => [key, scoreOf(key)]));
    const sectionScores = {
        RIASEC: Math.round(RIASEC_DIMENSIONS.reduce((sum, key) => sum + scoreOf(key), 0) / RIASEC_DIMENSIONS.length),
        ACADEMIC_STRENGTH: scoreOf('ACADEMIC_STRENGTH'),
        PERSONAL_VALUES: scoreOf('PERSONAL_VALUES'),
        PREFERENCES: scoreOf('PREFERENCES'),
    };
    const totalScore = Math.round(SCORE_DIMENSIONS.reduce((sum, key) => sum + scoreOf(key), 0) / SCORE_DIMENSIONS.length);
    return { riasecScores, sectionScores, totalScore };
}

function validatedScoreDetails(rawScores, answersWithQuestions) {
    if (!Array.isArray(rawScores)) {
        throw new EvidenceGroundingError('AI returned an invalid assessment score list.');
    }

    const submittedById = new Map(answersWithQuestions.map((answer) => [answer.questionId, answer]));
    const rawByDimension = new Map();
    for (const raw of rawScores) {
        if (!raw || !SCORE_DIMENSIONS.includes(raw.dimension) || rawByDimension.has(raw.dimension)) {
            throw new EvidenceGroundingError('AI returned a missing or duplicate assessment dimension.');
        }
        rawByDimension.set(raw.dimension, raw);
    }

    const details = {};
    for (const key of SCORE_DIMENSIONS) {
        const raw = rawByDimension.get(key);
        if (!raw || typeof raw !== 'object') {
            throw new EvidenceGroundingError(`AI returned an incomplete score for ${key}.`);
        }
        const score = Number(raw.score);
        if (!Number.isFinite(score) || score < 0 || score > 100) {
            throw new EvidenceGroundingError(`AI returned an invalid score for ${key}.`);
        }
        if (typeof raw.interpretation !== 'string' || !raw.interpretation.trim()) {
            throw new EvidenceGroundingError(`AI returned no interpretation for ${key}.`);
        }
        if (!CONFIDENCE_LEVELS.includes(raw.confidence) || !EVIDENCE_STATUSES.includes(raw.evidenceStatus)) {
            throw new EvidenceGroundingError(`AI returned invalid confidence details for ${key}.`);
        }

        const questionId = questionIdOf(raw.questionId);
        const quote = typeof raw.exactQuote === 'string' ? raw.exactQuote.trim() : '';
        const insufficient = raw.evidenceStatus === 'INSUFFICIENT';
        const answer = questionId ? submittedById.get(questionId) : null;
        const sources = answer ? [...answer.selectedAnswers, answer.writtenAnswer].filter(Boolean) : [];
        const exactQuote = sources.map((source) => exactAnswerExcerpt(source, quote)).find(Boolean);

        if (insufficient) {
            if (questionId || quote || score !== 50 || raw.confidence !== 'LOW') {
                throw new EvidenceGroundingError(`Unsupported evidence was returned for insufficient ${key} score.`);
            }
        } else if (!answer) {
            throw new EvidenceGroundingError('AI evidence does not match a submitted answer: questionId is not linked to this assessment attempt.');
        } else if (!quote || !exactQuote) {
            throw new EvidenceGroundingError('AI evidence does not match a submitted answer: exactQuote was not found in the cited answer.');
        }

        details[key] = {
            score: insufficient ? 50 : Math.round(score),
            explanation: raw.interpretation.trim().slice(0, 1000),
            confidence: insufficient ? 'LOW' : raw.confidence,
            evidenceStatus: raw.evidenceStatus,
            evidence: insufficient ? [] : [{ answerId: answer.questionId, quote: exactQuote }],
        };
    }
    return details;
}

function recommendationsFromResponse(entries, faculties) {
    const facultyById = new Map(faculties.map((faculty) => [faculty.facultyId, faculty]));
    const recommendations = [];
    const seenFacultyNames = new Set();
    for (const entry of entries) {
        if (typeof entry.facultyId !== 'string' || typeof entry.reason !== 'string' || !entry.reason.trim()) {
            throw new Error('AI returned an invalid faculty recommendation.');
        }
        const faculty = facultyById.get(entry.facultyId);
        if (!faculty) throw new Error('AI recommended a faculty outside the HAGE database.');
        const key = normalizeName(faculty.name);
        if (seenFacultyNames.has(key)) continue;
        seenFacultyNames.add(key);
        recommendations.push({
            faculty: faculty.offerings[0].faculty,
            reason: entry.reason.trim().slice(0, 2000),
            offeringFaculties: faculty.offeringIds,
        });
    }
    return recommendations;
}

export async function generateWithGeminiRetry(generate, wait = (delay) => new Promise((resolve) => setTimeout(resolve, delay))) {
    const delays = [500, 1000];
    for (let attempt = 0; ; attempt += 1) {
        try {
            return await generate();
        } catch (error) {
            const status = error?.status || error?.response?.status;
            if (![429, 503].includes(Number(status)) || attempt >= delays.length) throw error;
            await wait(delays[attempt]);
        }
    }
}

export function createAssessmentAnalyzer({
    facultyProvider = availableFacultyGroups,
    generateContent = (request) => genAI.models.generateContent(request),
    wait,
} = {}) {
    return async ({ assessmentResult, studentId, questions }) => {
        const answersWithQuestions = answerDetails(assessmentResult, studentId, questions);
        const faculties = await facultyProvider();
        const facultyCandidates = faculties.map(({ facultyId, name, description }) => ({ facultyId, name, description }));
        const prompt = `
You are HAGE, an educational and career guidance assistant. Analyze this student's complete assessment and identify evidence-backed score profiles.

Use only the answers attached to this student's assessment attempt. For every score detail return these separate fields: dimension, score, questionId, exactQuote, interpretation, confidence, and evidenceStatus. Use the exact questionId shown in the submitted answer records. exactQuote must be a short, contiguous verbatim quotation from that specific answer, in the student's original language. Never translate or paraphrase exactQuote. interpretation may paraphrase what the exactQuote indicates, but must not claim anything that the quotation does not support. A quote may support any clearly relevant dimension, so do not select a question solely from its category. For a dimension with no supporting answer (including an empty answer), use score 50, confidence LOW, evidenceStatus INSUFFICIENT, and empty strings for questionId and exactQuote. Never invent student statements, skills, credentials, experiences, or interests. Describe a possible strength as an indication when the student expressed interest rather than demonstrated ability.

SUBMITTED ANSWERS:
${JSON.stringify(answersWithQuestions)}

REAL ACTIVE FACULTY RECORDS IN HAGE:
${JSON.stringify(facultyCandidates)}

Return ONLY JSON matching the structured response format supplied by the API. Include exactly one score detail for every dimension listed here: ${SCORE_DIMENSIONS.join(', ')}.
{
  "analysis": "Personalized written analysis grounded in the student's answers.",
  "scores": [
    { "dimension": "REALISTIC", "score": 0, "questionId": "exact question ID from a submitted answer", "exactQuote": "short verbatim quote", "interpretation": "paraphrased meaning supported by the quote", "confidence": "LOW|MEDIUM|HIGH", "evidenceStatus": "SUFFICIENT|LIMITED|INSUFFICIENT" }
  ],
  "facultyRecommendations": [
    { "facultyId": "copy an exact facultyId from the HAGE records", "reason": "..." }
  ]
}

Recommend every distinct suitable faculty supported by the assessment. Do not invent universities, departments, faculties, or programs. When none are suitable or no faculty records are supplied, return an empty facultyRecommendations array.
`;
        const generateResponse = (contents) => generateWithGeminiRetry(
            () => generateContent({
                model: MODEL,
                contents,
                config: {
                    temperature: 0,
                    responseMimeType: 'application/json',
                    responseJsonSchema: ANALYSIS_RESPONSE_SCHEMA,
                },
            }),
            wait,
        );
        let response = await generateResponse(prompt);
        if (typeof response?.text !== 'string' || !response.text.trim()) throw new Error('AI did not return an assessment analysis.');

        let parsed = parseResponse(response.text);
        let scoreDetails;
        try {
            scoreDetails = validatedScoreDetails(
                parsed.scores,
                answersWithQuestions,
            );
        } catch (error) {
            if (!(error instanceof EvidenceGroundingError)) throw error;

            response = await generateResponse(`${prompt}\n\nGROUNDING CORRECTION: The prior JSON failed grounding validation. Regenerate the complete structured response. Copy each questionId and exactQuote from the same submitted answer record. Keep any paraphrase only in interpretation. Do not use an empty answer as evidence. For a dimension with no supporting answer, set score to 50, confidence to LOW, evidenceStatus to INSUFFICIENT, and questionId and exactQuote to empty strings. Do not invent any citation.`);
            if (typeof response?.text !== 'string' || !response.text.trim()) throw new Error('AI did not return an assessment analysis.');
            parsed = parseResponse(response.text);
            scoreDetails = validatedScoreDetails(
                parsed.scores,
                answersWithQuestions,
            );
        }
        const scores = aggregateAssessmentScores(scoreDetails);
        const recommendedFaculties = recommendationsFromResponse(parsed.facultyRecommendations, faculties);
        return {
            aiAnalysis: parsed.analysis.trim().slice(0, 5000),
            recommendedFaculties,
            answersWithQuestions,
            faculties,
            scoreDetails,
            ...scores,
            model: MODEL,
        };
    };
}

const defaultAnalyzer = createAssessmentAnalyzer();

export async function analyzeAssessment(input) {
    return defaultAnalyzer(input);
}
