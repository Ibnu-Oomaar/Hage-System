import Faculty from '../schema/faculty.schema.js';
import genAI from '../config/gemini.config.js';

const MODEL = 'gemini-3.5-flash-lite';
const RIASEC_DIMENSIONS = ['REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL'];

const normalizeName = (value) => value.trim().toLocaleLowerCase();

function answerDetails(answers, questions) {
    const questionMap = new Map(
        questions.map((question) => [question._id.toString(), question])
    );

    return answers.map((answer) => {
        const question = questionMap.get(answer.question.toString());

        if (!question) return null;

        return {
            section: question.category,
            riasecDimension: question.riasecDimension || null,
            questionType: question.questionType,
            question: question.question,
            selectedAnswers: question.options
                .filter((option) => answer.selectedOptions.includes(option.value))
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

function parseAnalysis(responseText, facultyGroups) {
    const start = responseText.indexOf('{');
    const end = responseText.lastIndexOf('}');
    if (start < 0 || end < start) throw new Error('AI returned an invalid assessment analysis.');

    let response;
    try {
        response = JSON.parse(responseText.slice(start, end + 1));
    } catch {
        throw new Error('AI returned an invalid assessment analysis.');
    }

    if (
        typeof response.analysis !== 'string' ||
        !response.analysis.trim() ||
        !Array.isArray(response.facultyRecommendations)
    ) {
        throw new Error('AI returned an incomplete assessment analysis.');
    }

    if (facultyGroups.length === 0) {
        return {
            aiAnalysis: response.analysis.trim().slice(0, 5000),
            recommendedFaculties: [],
        };
    }

    const facultyById = new Map(facultyGroups.map((faculty) => [faculty.facultyId, faculty]));
    const recommendations = [];
    const seenFacultyNames = new Set();

    for (const entry of response.facultyRecommendations) {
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
            offeringFaculties: recommendations.length === 0 ? faculty.offeringIds : [],
        });

        if (recommendations.length === 5) break;
    }

    return {
        aiAnalysis: response.analysis.trim().slice(0, 5000),
        recommendedFaculties: recommendations,
    };
}

export async function analyzeAssessment({ answers, questions, riasecScores, sectionScores }) {
    const answersWithQuestions = answerDetails(answers, questions);
    const faculties = await availableFacultyGroups();
    const profile = {
        scoredRiasecScores: Object.fromEntries(
            RIASEC_DIMENSIONS.map((dimension) => [dimension, riasecScores[dimension] || 0])
        ),
        scoredSectionScores: sectionScores,
        riasecChoiceAnswers: Object.fromEntries(
            RIASEC_DIMENSIONS.map((dimension) => [
                dimension,
                answersWithQuestions
                    .filter((answer) =>
                        answer.section === 'RIASEC' &&
                        answer.questionType !== 'TEXT' &&
                        answer.riasecDimension === dimension
                    )
                    .map(({ question, selectedAnswers, writtenAnswer }) => ({
                        question,
                        selectedAnswers,
                        writtenAnswer,
                    })),
            ])
        ),
        riasecWrittenResponses: answersWithQuestions
            .filter((answer) => answer.section === 'RIASEC' && answer.questionType === 'TEXT' && answer.writtenAnswer)
            .map(({ question, writtenAnswer }) => ({ question, writtenAnswer })),
        answers: answersWithQuestions,
    };
    const facultyCandidates = faculties.map(({ facultyId, name, description }) => ({
        facultyId,
        name,
        description,
    }));

    const prompt = `
You are HAGE, an educational and career guidance assistant. Analyze the student's complete assessment and then recommend suitable faculties.

Base the analysis on the student's submitted answers. For RIASEC, assess REALISTIC, INVESTIGATIVE, ARTISTIC, SOCIAL, ENTERPRISING, and CONVENTIONAL separately. Use dimension-specific selected choices as evidence for the corresponding dimension. Treat every written RIASEC response as broad evidence that may apply to any of the six dimensions, even if the stored question metadata names only one dimension; evaluate the actual wording for each dimension and state where evidence is limited. Use writtenAnswer verbatim as the student's evidence. Numeric scores are summaries of scored choices only and must never serve as independent evidence of an interest or replace answer content. A zero score is not evidence of low interest and must not override a written answer. Do not invent interests or treat a dimension label as evidence.

COMPLETE ASSESSMENT:
${JSON.stringify(profile)}

REAL ACTIVE FACULTY RECORDS IN THE HAGE DATABASE:
${JSON.stringify(facultyCandidates)}

Return ONLY one JSON object with:
{
  "analysis": "A personalized analysis that explicitly addresses all six RIASEC dimensions using the student's actual written RIASEC response as broad evidence, plus academic strengths, personal values, learning and working preferences, and any relevant uncertainty. Do not promise outcomes or name universities, departments, faculties, or academic programs. Keep this under 4500 characters.",
  "facultyRecommendations": [
    { "facultyId": "one facultyId copied exactly from the supplied database", "reason": "Explain how the faculty fits the student's interests, academic strengths, values, and preferences. Do not name universities, departments, programs, or unsupported career facts." }
  ]
}

Recommend up to five distinct faculties only when supported by the complete assessment. Every facultyId must exactly equal a top-level facultyId value in the supplied database. If none are suitable or the database is empty, use an empty facultyRecommendations array. Do not invent any faculties or programs. Do not recommend a university; the student chooses from the verified offerings after the faculty recommendation.
`;

    const aiResponse = await genAI.models.generateContent({
        model: MODEL,
        contents: prompt,
    });

    if (typeof aiResponse.text !== 'string' || !aiResponse.text.trim()) {
        throw new Error('AI did not return an assessment analysis.');
    }

    return {
        ...parseAnalysis(aiResponse.text, faculties),
        answersWithQuestions,
        faculties,
        model: MODEL,
    };
}

