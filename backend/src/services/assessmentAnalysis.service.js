
import Faculty from '../schema/faculty.schema.js';
import genAI from '../config/gemini.config.js';

const MODEL = 'gemini-3.5-flash-lite';

const RIASEC_DIMENSIONS = [
    'REALISTIC',
    'INVESTIGATIVE',
    'ARTISTIC',
    'SOCIAL',
    'ENTERPRISING',
    'CONVENTIONAL',
];

const SCORE_DIMENSIONS = [
    ...RIASEC_DIMENSIONS,
    'ACADEMIC_STRENGTH',
    'PERSONAL_VALUES',
    'PREFERENCES',
];

const CONFIDENCE_LEVELS = ['LOW', 'MEDIUM', 'HIGH'];
const EVIDENCE_STATUSES = ['SUFFICIENT', 'LIMITED', 'INSUFFICIENT'];

const normalizeName = (value) =>
    String(value || '').trim().toLocaleLowerCase();

const idOf = (value) =>
    (value?._id || value)?.toString();

const questionIdOf = (value) =>
    idOf(value)?.trim().toLocaleLowerCase() || '';

class EvidenceGroundingError extends Error {
    constructor(message) {
        super(message);
        this.name = 'EvidenceGroundingError';
    }
}

const ANALYSIS_RESPONSE_SCHEMA = {
    type: 'object',
    properties: {
        analysis: {
            type: 'string',
        },
        scores: {
            type: 'array',
            minItems: SCORE_DIMENSIONS.length,
            maxItems: SCORE_DIMENSIONS.length,
            items: {
                type: 'object',
                properties: {
                    dimension: {
                        type: 'string',
                        enum: SCORE_DIMENSIONS,
                    },
                    score: {
                        type: 'number',
                        minimum: 0,
                        maximum: 100,
                    },
                    questionId: {
                        type: 'string',
                    },
                    exactQuote: {
                        type: 'string',
                    },
                    interpretation: {
                        type: 'string',
                    },
                    confidence: {
                        type: 'string',
                        enum: CONFIDENCE_LEVELS,
                    },
                    evidenceStatus: {
                        type: 'string',
                        enum: EVIDENCE_STATUSES,
                    },
                },
                required: [
                    'dimension',
                    'score',
                    'questionId',
                    'exactQuote',
                    'interpretation',
                    'confidence',
                    'evidenceStatus',
                ],
                additionalProperties: false,
            },
        },
        facultyRecommendations: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    facultyId: {
                        type: 'string',
                    },
                    reason: {
                        type: 'string',
                    },
                },
                required: ['facultyId', 'reason'],
                additionalProperties: false,
            },
        },
    },
    required: [
        'analysis',
        'scores',
        'facultyRecommendations',
    ],
    additionalProperties: false,
};

function answerDetails(assessmentResult, studentId, questions) {
    if (
        !assessmentResult ||
        !studentId ||
        questionIdOf(assessmentResult.student) !== questionIdOf(studentId)
    ) {
        throw new EvidenceGroundingError(
            'Assessment answers do not belong to the authenticated student.'
        );
    }

    const answers = assessmentResult.answers || [];

    const snapshotQuestionIds = new Set(
        (assessmentResult.questionSnapshot || [])
            .map((snapshot) => questionIdOf(snapshot.question))
            .filter(Boolean)
    );

    const attemptQuestionIds = snapshotQuestionIds.size
        ? snapshotQuestionIds
        : new Set(
            answers
                .map((answer) => questionIdOf(answer.question))
                .filter(Boolean)
        );

    const questionMap = new Map(
        questions.map((question) => [
            questionIdOf(question._id),
            question,
        ])
    );

    return answers.map((answer) => {
        const questionId = questionIdOf(answer.question);
        const question = questionMap.get(questionId);

        if (
            !questionId ||
            !attemptQuestionIds.has(questionId) ||
            !question
        ) {
            throw new EvidenceGroundingError(
                'A submitted answer is not linked to a question in this assessment attempt.'
            );
        }

        if (
            assessmentResult.assessment &&
            question.assessment &&
            questionIdOf(assessmentResult.assessment) !==
                questionIdOf(question.assessment)
        ) {
            throw new EvidenceGroundingError(
                'A submitted answer references a question outside this assessment attempt.'
            );
        }

        return {
            questionId,
            section: question.category,
            riasecDimension: question.riasecDimension || null,
            questionType: question.questionType,
            question: question.question,

            selectedAnswers: (question.options || [])
                .filter((option) =>
                    (answer.selectedOptions || []).includes(option.value)
                )
                .map((option) => option.label),

            writtenAnswer:
                typeof answer.textAnswer === 'string'
                    ? answer.textAnswer.trim()
                    : '',
        };
    });
}

async function availableFacultyGroups() {
    const faculties = await Faculty.find({
        status: 'ACTIVE',
    })
        .select('name description department')
        .populate({
            path: 'department',
            match: {
                status: 'ACTIVE',
            },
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
    if (typeof responseText !== 'string' || !responseText.trim()) {
        throw new Error('AI returned an empty assessment analysis.');
    }

    const start = responseText.indexOf('{');
    const end = responseText.lastIndexOf('}');

    if (start < 0 || end < start) {
        throw new Error('AI returned an invalid assessment analysis.');
    }

    let response;

    try {
        response = JSON.parse(
            responseText.slice(start, end + 1)
        );
    } catch {
        throw new Error('AI returned an invalid assessment analysis.');
    }

    if (
        typeof response.analysis !== 'string' ||
        !response.analysis.trim() ||
        !Array.isArray(response.scores) ||
        !Array.isArray(response.facultyRecommendations)
    ) {
        throw new Error('AI returned an incomplete assessment analysis.');
    }

    return response;
}

function evidenceTokens(value) {
    return [
        ...String(value || '').matchAll(/[\p{L}\p{M}\p{N}]+/gu),
    ].map((match) => ({
        value: match[0]
            .normalize('NFKC')
            .toLocaleLowerCase(),
        index: match.index,
        length: match[0].length,
    }));
}

function exactAnswerExcerpt(source, candidate) {
    const sourceTokens = evidenceTokens(source);
    const candidateTokens = evidenceTokens(candidate);

    if (
        candidateTokens.length === 0 ||
        candidateTokens.length > sourceTokens.length
    ) {
        return null;
    }

    for (
        let start = 0;
        start <= sourceTokens.length - candidateTokens.length;
        start += 1
    ) {
        const matches = candidateTokens.every(
            (token, offset) =>
                token.value === sourceTokens[start + offset].value
        );

        if (!matches) continue;

        const first = sourceTokens[start];
        const last =
            sourceTokens[start + candidateTokens.length - 1];

        return source.slice(
            first.index,
            last.index + last.length
        );
    }

    return null;
}

export function aggregateAssessmentScores(scoreDetails) {
    const scoreOf = (key) =>
        Number(scoreDetails?.[key]?.score ?? 50);

    const riasecScores = Object.fromEntries(
        RIASEC_DIMENSIONS.map((key) => [
            key,
            scoreOf(key),
        ])
    );

    const sectionScores = {
        RIASEC: Math.round(
            RIASEC_DIMENSIONS.reduce(
                (sum, key) => sum + scoreOf(key),
                0
            ) / RIASEC_DIMENSIONS.length
        ),

        ACADEMIC_STRENGTH: scoreOf('ACADEMIC_STRENGTH'),
        PERSONAL_VALUES: scoreOf('PERSONAL_VALUES'),
        PREFERENCES: scoreOf('PREFERENCES'),
    };

    const totalScore = Math.round(
        SCORE_DIMENSIONS.reduce(
            (sum, key) => sum + scoreOf(key),
            0
        ) / SCORE_DIMENSIONS.length
    );

    return {
        riasecScores,
        sectionScores,
        totalScore,
    };
}

function validatedScoreDetails(rawScores, answersWithQuestions) {
    if (!Array.isArray(rawScores)) {
        throw new EvidenceGroundingError(
            'AI returned an invalid assessment score list.'
        );
    }

    const submittedById = new Map(
        answersWithQuestions.map((answer) => [
            answer.questionId,
            answer,
        ])
    );

    const rawByDimension = new Map();

    for (const raw of rawScores) {
        if (
            !raw ||
            !SCORE_DIMENSIONS.includes(raw.dimension) ||
            rawByDimension.has(raw.dimension)
        ) {
            throw new EvidenceGroundingError(
                'AI returned a missing or duplicate assessment dimension.'
            );
        }

        rawByDimension.set(raw.dimension, raw);
    }

    const details = {};

    for (const key of SCORE_DIMENSIONS) {
        const raw = rawByDimension.get(key);

        if (!raw || typeof raw !== 'object') {
            throw new EvidenceGroundingError(
                `AI returned an incomplete score for ${key}.`
            );
        }

        const score = Number(raw.score);

        if (
            !Number.isFinite(score) ||
            score < 0 ||
            score > 100
        ) {
            throw new EvidenceGroundingError(
                `AI returned an invalid score for ${key}.`
            );
        }

        if (
            !CONFIDENCE_LEVELS.includes(raw.confidence) ||
            !EVIDENCE_STATUSES.includes(raw.evidenceStatus)
        ) {
            throw new EvidenceGroundingError(
                `AI returned invalid confidence details for ${key}.`
            );
        }

        const questionId = questionIdOf(raw.questionId);

        const quote =
            typeof raw.exactQuote === 'string'
                ? raw.exactQuote.trim()
                : '';

        const insufficient =
            raw.evidenceStatus === 'INSUFFICIENT';

        const answer = questionId
            ? submittedById.get(questionId)
            : null;

        const interpretation =
            typeof raw.interpretation === 'string'
                ? raw.interpretation.trim()
                : '';

        // Interpretation is required only when evidence exists.
        if (!insufficient && !interpretation) {
            throw new EvidenceGroundingError(
                `AI returned no interpretation for ${key}.`
            );
        }

        const sources = answer
            ? [
                ...answer.selectedAnswers,
                answer.writtenAnswer,
            ].filter(Boolean)
            : [];

        const exactQuote = sources
            .map((source) =>
                exactAnswerExcerpt(source, quote)
            )
            .find(Boolean);

        if (insufficient) {
            if (
                questionId ||
                quote ||
                score !== 50 ||
                raw.confidence !== 'LOW'
            ) {
                throw new EvidenceGroundingError(
                    `Unsupported evidence was returned for insufficient ${key} score.`
                );
            }
        } else if (!answer) {
            throw new EvidenceGroundingError(
                'AI evidence does not match a submitted answer: questionId is not linked to this assessment attempt.'
            );
        } else if (!quote || !exactQuote) {
            throw new EvidenceGroundingError(
                'AI evidence does not match a submitted answer: exactQuote was not found in the cited answer.'
            );
        }

        details[key] = {
            score: insufficient ? 50 : Math.round(score),

            explanation: (
                insufficient
                    ? `Insufficient evidence to evaluate ${key} from the student's submitted answers.`
                    : interpretation
            ).slice(0, 1000),

            confidence: insufficient
                ? 'LOW'
                : raw.confidence,

            evidenceStatus: raw.evidenceStatus,

            evidence: insufficient
                ? []
                : [
                    {
                        answerId: answer.questionId,
                        quote: exactQuote,
                    },
                ],
        };
    }

    return details;
}

function recommendationsFromResponse(entries, faculties) {
    const facultyById = new Map(
        faculties.map((faculty) => [
            faculty.facultyId,
            faculty,
        ])
    );

    const recommendations = [];
    const seenFacultyNames = new Set();

    for (const entry of entries) {
        if (
            typeof entry.facultyId !== 'string' ||
            typeof entry.reason !== 'string' ||
            !entry.reason.trim()
        ) {
            throw new Error(
                'AI returned an invalid faculty recommendation.'
            );
        }

        const faculty = facultyById.get(entry.facultyId);

        if (!faculty || !faculty.offerings.length) {
            throw new Error(
                'AI recommended a faculty outside the HAGE database.'
            );
        }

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

export async function generateWithGeminiRetry(
    generate,
    wait = (delay) =>
        new Promise((resolve) => setTimeout(resolve, delay))
) {
    const delays = [2000, 4000, 8000, 12000];

    for (let attempt = 0; ; attempt += 1) {
        try {
            return await generate();
        } catch (error) {
            const status = Number(
                error?.status || error?.response?.status
            );

            if (
                ![429, 503].includes(status) ||
                attempt >= delays.length
            ) {
                throw error;
            }

            console.warn(
                `Gemini temporarily unavailable. Retry ${attempt + 1}/${delays.length} in ${delays[attempt]}ms`
            );

            await wait(delays[attempt]);
        }
    }
}

export function createAssessmentAnalyzer({
    facultyProvider = availableFacultyGroups,
    generateContent = (request) =>
        genAI.models.generateContent(request),
    wait,
} = {}) {
    return async ({
        assessmentResult,
        studentId,
        questions,
    }) => {
        const answersWithQuestions = answerDetails(
            assessmentResult,
            studentId,
            questions
        );

        const faculties = await facultyProvider();

        const facultyCandidates = faculties.map(
            ({ facultyId, name, description }) => ({
                facultyId,
                name,
                description,
            })
        );

        const prompt = `
You are HAGE, an educational and career guidance assistant.

Analyze this student's complete assessment and identify evidence-backed score profiles.

IMPORTANT RULES:

1. Use ONLY answers attached to this student's assessment attempt.
2. Return exactly one score for every required dimension.
3. Never invent student statements, skills, credentials, experiences, or interests.
4. Use the exact questionId from the submitted answer records.
5. exactQuote must be a short, contiguous, verbatim quotation from the student's original answer.
6. Never translate or paraphrase exactQuote.
7. interpretation may explain what the quotation indicates, but must not claim anything unsupported by the quotation.
8. A quote may support any clearly relevant dimension, regardless of its question category.
9. Describe a possible strength as an indication when the student expressed interest rather than demonstrated ability.
10. If there is no supporting evidence for a dimension, including an empty answer, return:
    - score: 50
    - confidence: LOW
    - evidenceStatus: INSUFFICIENT
    - questionId: ""
    - exactQuote: ""
    - interpretation: ""
11. Do not force a score when the evidence is insufficient.

SUBMITTED ANSWERS:
${JSON.stringify(answersWithQuestions)}

REAL ACTIVE FACULTY RECORDS IN HAGE:
${JSON.stringify(facultyCandidates)}

FACULTY RECOMMENDATION RULES:

- Recommend only faculties listed in the HAGE database records above.
- Use the exact facultyId provided.
- Recommend every distinct suitable faculty supported by the assessment.
- Do not invent universities, departments, faculties, or programs.
- If no faculty is suitable, return an empty facultyRecommendations array.

Return ONLY JSON matching the structured response format.

Required dimensions:
${SCORE_DIMENSIONS.join(', ')}

Example structure:
{
  "analysis": "Personalized analysis based on submitted answers.",
  "scores": [
    {
      "dimension": "REALISTIC",
      "score": 50,
      "questionId": "",
      "exactQuote": "",
      "interpretation": "",
      "confidence": "LOW",
      "evidenceStatus": "INSUFFICIENT"
    }
  ],
  "facultyRecommendations": []
}
`;

        const generateResponse = (contents) =>
            generateWithGeminiRetry(
                () =>
                    generateContent({
                        model: MODEL,
                        contents,
                        config: {
                            temperature: 0,
                            responseMimeType: 'application/json',
                            responseJsonSchema: ANALYSIS_RESPONSE_SCHEMA,
                        },
                    }),
                wait
            );

        let response = await generateResponse(prompt);

        if (
            typeof response?.text !== 'string' ||
            !response.text.trim()
        ) {
            throw new Error(
                'AI did not return an assessment analysis.'
            );
        }

        let parsed = parseResponse(response.text);
        let scoreDetails;

        try {
            scoreDetails = validatedScoreDetails(
                parsed.scores,
                answersWithQuestions
            );
        } catch (error) {
            if (!(error instanceof EvidenceGroundingError)) {
                throw error;
            }

            console.warn(
                'Assessment evidence validation failed. Requesting one corrected response:',
                error.message
            );

            const correctionPrompt = `
${prompt}

GROUNDING CORRECTION:

The previous response failed evidence validation.

Regenerate the COMPLETE JSON response.

For every dimension:
- Copy questionId from the same submitted answer record.
- Copy exactQuote as a contiguous verbatim quotation from that answer.
- Keep explanations and paraphrases ONLY in interpretation.
- Never use an empty answer as evidence.
- Never invent evidence.

For a dimension without supporting evidence, return:
{
  "score": 50,
  "questionId": "",
  "exactQuote": "",
  "interpretation": "",
  "confidence": "LOW",
  "evidenceStatus": "INSUFFICIENT"
}

Return exactly one score detail for every required dimension.
`;

            response = await generateResponse(correctionPrompt);

            if (
                typeof response?.text !== 'string' ||
                !response.text.trim()
            ) {
                throw new Error(
                    'AI did not return a corrected assessment analysis.'
                );
            }

            parsed = parseResponse(response.text);

            scoreDetails = validatedScoreDetails(
                parsed.scores,
                answersWithQuestions
            );
        }

        const scores = aggregateAssessmentScores(scoreDetails);

        const recommendedFaculties = recommendationsFromResponse(
            parsed.facultyRecommendations,
            faculties
        );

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
