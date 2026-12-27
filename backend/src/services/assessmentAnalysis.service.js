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
const SECTION_KEYS = ['RIASEC', 'ACADEMIC_STRENGTH', 'PERSONAL_VALUES', 'PREFERENCES'];
const CONFIDENCE_LEVELS = ['LOW', 'MEDIUM', 'HIGH'];
const EVIDENCE_STATUSES = ['SUFFICIENT', 'LIMITED', 'INSUFFICIENT'];

const normalizeName = (value) => value.trim().toLocaleLowerCase();
const idOf = (value) => (value?._id || value)?.toString();

function answerDetails(answers, questions) {
    const questionMap = new Map(
        questions.map((question) => [question._id.toString(), question])
    );

    return answers.map((answer) => {
        const question = questionMap.get(idOf(answer.question));
        if (!question) return null;

        return {
            answerId: question._id.toString(),
            section: question.category,
            riasecDimension: question.riasecDimension || null,
            questionType: question.questionType,
            question: question.question,
            selectedAnswers: question.options
                .filter((option) => (answer.selectedOptions || []).includes(option.value))
                .map((option) => option.label),
            writtenAnswer: answer.textAnswer || '',
        };
    }).filter(Boolean);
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

function makeChoiceScoreDetails(answers, questions) {
    const questionMap = new Map(questions.map((question) => [question._id.toString(), question]));
    const values = Object.fromEntries(SCORE_DIMENSIONS.map((key) => [key, { score: 0, maximum: 0, evidence: [] }]));

    for (const answer of answers) {
        const question = questionMap.get(idOf(answer.question));
        if (!question || question.questionType === 'TEXT') continue;
        const key = question.category === 'RIASEC' ? question.riasecDimension : question.category;
        const target = values[key];
        if (!target) continue;

        const selected = question.options.filter((option) => (answer.selectedOptions || []).includes(option.value));
        const maximum = question.questionType === 'MULTIPLE_CHOICE'
            ? question.options.reduce((total, option) => total + Math.max(0, option.score || 0), 0)
            : Math.max(0, ...question.options.map((option) => option.score || 0));
        target.maximum += maximum;
        target.score += selected.reduce((total, option) => total + (option.score || 0), 0);
        for (const option of selected) {
            target.evidence.push({ answerId: question._id.toString(), quote: option.label });
        }
    }

    return Object.fromEntries(SCORE_DIMENSIONS.map((key) => {
        const item = values[key];
        if (item.maximum === 0) {
            return [key, {
                score: 50,
                explanation: 'There is not enough scored answer evidence to assign a numeric score.',
                confidence: 'LOW',
                evidenceStatus: 'INSUFFICIENT',
                evidence: [],
            }];
        }
        return [key, {
            score: Math.round((item.score / item.maximum) * 100),
            explanation: 'Calculated from the scored choices selected in this assessment.',
            confidence: 'MEDIUM',
            evidenceStatus: item.evidence.length ? 'SUFFICIENT' : 'LIMITED',
            evidence: item.evidence,
        }];
    }));
}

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

function validatedScoreDetails(rawScores, answersWithQuestions, fallbackScores) {
    if (!rawScores || typeof rawScores !== 'object') return fallbackScores;

    const submittedById = new Map(answersWithQuestions.map((answer) => [answer.answerId, answer]));
    const details = {};
    for (const key of SCORE_DIMENSIONS) {
        const raw = rawScores[key];
        if (!raw || typeof raw !== 'object') throw new Error(`AI returned an incomplete score for ${key}.`);
        const score = Number(raw.score);
        if (!Number.isFinite(score) || score < 0 || score > 100) throw new Error(`AI returned an invalid score for ${key}.`);
        if (typeof raw.explanation !== 'string' || !raw.explanation.trim()) throw new Error(`AI returned no explanation for ${key}.`);
        if (!CONFIDENCE_LEVELS.includes(raw.confidence) || !EVIDENCE_STATUSES.includes(raw.evidenceStatus)) {
            throw new Error(`AI returned invalid confidence details for ${key}.`);
        }
        if (!Array.isArray(raw.evidence)) throw new Error(`AI returned invalid evidence for ${key}.`);

        const evidence = raw.evidence.map((item) => {
            const answer = submittedById.get(String(item.answerId));
            const quote = typeof item.quote === 'string' ? item.quote.trim() : '';
            const sources = answer ? [...answer.selectedAnswers, answer.writtenAnswer].filter(Boolean) : [];
            if (!answer || !quote || !sources.some((source) => source.toLocaleLowerCase().includes(quote.toLocaleLowerCase()))) {
                throw new Error('AI evidence does not match a submitted answer.');
            }
            return { answerId: answer.answerId, quote };
        });

        const insufficient = raw.evidenceStatus === 'INSUFFICIENT';
        details[key] = {
            score: insufficient ? 50 : Math.round(score),
            explanation: raw.explanation.trim().slice(0, 1000),
            confidence: insufficient ? 'LOW' : raw.confidence,
            evidenceStatus: raw.evidenceStatus,
            evidence: insufficient ? [] : evidence,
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
    return async ({ answers, questions }) => {
        const answersWithQuestions = answerDetails(answers, questions);
        const faculties = await facultyProvider();
        const facultyCandidates = faculties.map(({ facultyId, name, description }) => ({ facultyId, name, description }));
        const prompt = `
You are HAGE, an educational and career guidance assistant. Analyze this student's complete assessment and identify evidence-backed score profiles.

Use only submitted answer text and selected choices. For every score, use a 0 to 100 scale. A score of 50 is neutral when there is insufficient evidence; label that dimension INSUFFICIENT, use LOW confidence, and provide no evidence. Never infer a low score from missing evidence. For sufficient or limited evidence, cite one or more exact, contiguous quotes from submitted answers or selected choice labels. Each quote must be verbatim and must include the corresponding answerId. Assess each RIASEC dimension independently; one written response can support several dimensions when its wording provides evidence. Score academic strengths, personal values, and preferences from their corresponding answers.

SUBMITTED ANSWERS:
${JSON.stringify(answersWithQuestions)}

REAL ACTIVE FACULTY RECORDS IN HAGE:
${JSON.stringify(facultyCandidates)}

Return ONLY a JSON object with this shape:
{
  "analysis": "Personalized written analysis grounded in the student's answers.",
  "scores": {
    "REALISTIC": { "score": 0, "explanation": "...", "confidence": "LOW|MEDIUM|HIGH", "evidenceStatus": "SUFFICIENT|LIMITED|INSUFFICIENT", "evidence": [{ "answerId": "...", "quote": "exact submitted text" }] },
    "INVESTIGATIVE": { "score": 0, "explanation": "...", "confidence": "LOW|MEDIUM|HIGH", "evidenceStatus": "SUFFICIENT|LIMITED|INSUFFICIENT", "evidence": [] },
    "ARTISTIC": { "score": 0, "explanation": "...", "confidence": "LOW|MEDIUM|HIGH", "evidenceStatus": "SUFFICIENT|LIMITED|INSUFFICIENT", "evidence": [] },
    "SOCIAL": { "score": 0, "explanation": "...", "confidence": "LOW|MEDIUM|HIGH", "evidenceStatus": "SUFFICIENT|LIMITED|INSUFFICIENT", "evidence": [] },
    "ENTERPRISING": { "score": 0, "explanation": "...", "confidence": "LOW|MEDIUM|HIGH", "evidenceStatus": "SUFFICIENT|LIMITED|INSUFFICIENT", "evidence": [] },
    "CONVENTIONAL": { "score": 0, "explanation": "...", "confidence": "LOW|MEDIUM|HIGH", "evidenceStatus": "SUFFICIENT|LIMITED|INSUFFICIENT", "evidence": [] },
    "ACADEMIC_STRENGTH": { "score": 0, "explanation": "...", "confidence": "LOW|MEDIUM|HIGH", "evidenceStatus": "SUFFICIENT|LIMITED|INSUFFICIENT", "evidence": [] },
    "PERSONAL_VALUES": { "score": 0, "explanation": "...", "confidence": "LOW|MEDIUM|HIGH", "evidenceStatus": "SUFFICIENT|LIMITED|INSUFFICIENT", "evidence": [] },
    "PREFERENCES": { "score": 0, "explanation": "...", "confidence": "LOW|MEDIUM|HIGH", "evidenceStatus": "SUFFICIENT|LIMITED|INSUFFICIENT", "evidence": [] }
  },
  "facultyRecommendations": [
    { "facultyId": "copy an exact facultyId from the HAGE records", "reason": "..." }
  ]
}

Recommend every distinct suitable faculty supported by the assessment. Do not invent universities, departments, faculties, or programs. When none are suitable or no faculty records are supplied, return an empty facultyRecommendations array.
`;
        const response = await generateWithGeminiRetry(
            () => generateContent({ model: MODEL, contents: prompt, config: { temperature: 0 } }),
            wait,
        );
        if (typeof response?.text !== 'string' || !response.text.trim()) throw new Error('AI did not return an assessment analysis.');

        const parsed = parseResponse(response.text);
        const scoreDetails = validatedScoreDetails(
            parsed.scores,
            answersWithQuestions,
            makeChoiceScoreDetails(answers, questions),
        );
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
