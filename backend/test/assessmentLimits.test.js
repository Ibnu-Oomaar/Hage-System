import test from 'node:test';
import assert from 'node:assert/strict';

process.env.GEMINI_API_KEY ||= 'assessment-limits-test-key';

const mongoose = (await import('mongoose')).default;
const Assessment = (await import('../src/schema/assessment.schema.js')).default;
const AssessmentResult = (await import('../src/schema/assessmentResult.schema.js')).default;
const AssessmentQuestion = (await import('../src/schema/assessmentQuestion.schema.js')).default;
const AIRecommendation = (await import('../src/schema/aiRecommendation.schema.js')).default;
const Faculty = (await import('../src/schema/faculty.schema.js')).default;
const genAI = (await import('../src/config/gemini.config.js')).default;
const { createAssessmentAttempt, deleteStudentAssessmentAttempt } = await import('../src/services/assessment.service.js');
const { createAssessmentResult } = await import('../src/controllers/user/assessmentResult.controller.js');
const { analyzeAssessment } = await import('../src/services/assessmentAnalysis.service.js');
const { generateAIRecommendation } = await import('../src/controllers/user/aiRecommendation.controller.js');

const SCORE_DIMENSIONS = [
    'REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL',
    'ACADEMIC_STRENGTH', 'PERSONAL_VALUES', 'PREFERENCES',
];

function groundedScores(questionId, exactQuote) {
    return SCORE_DIMENSIONS.map((dimension) => ({
        dimension,
        score: 65,
        questionId: questionId.toString(),
        exactQuote,
        interpretation: `The answer indicates evidence relevant to ${dimension}.`,
        confidence: 'MEDIUM',
        evidenceStatus: 'SUFFICIENT',
    }));
}

function queryResult(value) {
    const query = {
        select() { return query; },
        populate() { return query; },
        session() { return query; },
        lean() { return query; },
        sort() { return query; },
        then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
    };
    return query;
}

function responseRecorder() {
    return {
        statusCode: null,
        body: null,
        status(code) { this.statusCode = code; return this; },
        json(body) { this.body = body; return this; },
    };
}

test('the same student can start multiple independent attempts of the same assessment', async () => {
    const original = {
        exists: AssessmentResult.exists,
        create: AssessmentResult.create,
    };
    const created = [];
    AssessmentResult.exists = async () => false;
    AssessmentResult.create = async (document) => {
        const attempt = { ...document, _id: new mongoose.Types.ObjectId() };
        created.push(attempt);
        return attempt;
    };

    try {
        const studentId = new mongoose.Types.ObjectId();
        const assessment = { _id: new mongoose.Types.ObjectId(), slug: 'student-assessment' };
        const first = await createAssessmentAttempt({ studentId, assessment });
        const second = await createAssessmentAttempt({ studentId, assessment });

        assert.equal(created.length, 2);
        assert.notEqual(first._id.toString(), second._id.toString());
        assert.notEqual(first.resultSlug, second.resultSlug);
        assert.equal(first.student.toString(), studentId.toString());
        assert.equal(second.student.toString(), studentId.toString());
        assert.equal(first.assessment.toString(), assessment._id.toString());
        assert.equal(second.assessment.toString(), assessment._id.toString());
        assert.equal(first.status, 'IN_PROGRESS');
        assert.equal(second.status, 'IN_PROGRESS');
    } finally {
        AssessmentResult.exists = original.exists;
        AssessmentResult.create = original.create;
    }
});

test('starting another attempt creates a new result even when an older draft exists, while ordinary start resumes it', async () => {
    const originals = {
        assessmentFindOne: Assessment.findOne,
        assessmentFind: Assessment.find,
        resultExists: AssessmentResult.exists,
        resultCreate: AssessmentResult.create,
        resultFindOne: AssessmentResult.findOne,
        resultUpdateMany: AssessmentResult.updateMany,
        questionFind: AssessmentQuestion.find,
        questionUpdateMany: AssessmentQuestion.updateMany,
    };
    const studentId = new mongoose.Types.ObjectId();
    const assessment = {
        _id: new mongoose.Types.ObjectId(),
        slug: 'student-assessment',
        publicationStatus: 'PUBLISHED',
        accessStatus: 'OPEN',
    };
    const activeQuestions = [
        { _id: new mongoose.Types.ObjectId(), category: 'RIASEC', questionType: 'TEXT', options: [] },
        { _id: new mongoose.Types.ObjectId(), category: 'ACADEMIC_STRENGTH', questionType: 'TEXT', options: [] },
        { _id: new mongoose.Types.ObjectId(), category: 'PERSONAL_VALUES', questionType: 'TEXT', options: [] },
        { _id: new mongoose.Types.ObjectId(), category: 'PREFERENCES', questionType: 'TEXT', options: [] },
    ];
    const existingDraft = {
        _id: new mongoose.Types.ObjectId(),
        student: studentId,
        assessment: assessment._id,
        status: 'IN_PROGRESS',
    };
    const created = [];
    Assessment.findOne = async () => assessment;
    Assessment.find = () => queryResult([]);
    AssessmentResult.updateMany = async () => ({ modifiedCount: 0 });
    AssessmentQuestion.updateMany = async () => ({ modifiedCount: 0 });
    AssessmentQuestion.find = () => queryResult(activeQuestions);
    AssessmentResult.findOne = () => queryResult(existingDraft);
    AssessmentResult.exists = async () => false;
    AssessmentResult.create = async (document) => {
        const result = { ...document, _id: new mongoose.Types.ObjectId() };
        created.push(result);
        return result;
    };

    try {
        const firstResponse = responseRecorder();
        await createAssessmentResult({ user: { id: studentId }, body: { forceNew: true } }, firstResponse);
        const secondResponse = responseRecorder();
        await createAssessmentResult({ user: { id: studentId }, body: { forceNew: true } }, secondResponse);

        assert.equal(firstResponse.statusCode, 201);
        assert.equal(secondResponse.statusCode, 201);
        assert.equal(created.length, 2);
        assert.notEqual(
            firstResponse.body.data.assessmentResult._id.toString(),
            secondResponse.body.data.assessmentResult._id.toString(),
        );
        assert.equal(firstResponse.body.data.assessmentResult.student.toString(), studentId.toString());
        assert.equal(secondResponse.body.data.assessmentResult.student.toString(), studentId.toString());

        const resumeResponse = responseRecorder();
        await createAssessmentResult({ user: { id: studentId }, body: {} }, resumeResponse);
        assert.equal(resumeResponse.statusCode, 200);
        assert.equal(resumeResponse.body.data.resumed, true);
        assert.equal(resumeResponse.body.data.assessmentResult._id.toString(), existingDraft._id.toString());
        assert.equal(created.length, 2);
    } finally {
        Assessment.findOne = originals.assessmentFindOne;
        Assessment.find = originals.assessmentFind;
        AssessmentResult.exists = originals.resultExists;
        AssessmentResult.create = originals.resultCreate;
        AssessmentResult.findOne = originals.resultFindOne;
        AssessmentResult.updateMany = originals.resultUpdateMany;
        AssessmentQuestion.find = originals.questionFind;
        AssessmentQuestion.updateMany = originals.questionUpdateMany;
    }
});

test('deleting one attempt removes only its student-owned recommendations and preserves shared questions', async () => {
    const original = {
        resultFindOne: AssessmentResult.findOne,
        resultDeleteOne: AssessmentResult.deleteOne,
        recommendationFind: AIRecommendation.find,
        recommendationDeleteMany: AIRecommendation.deleteMany,
        getClient: mongoose.connection.getClient,
    };
    const studentId = new mongoose.Types.ObjectId();
    const resultId = new mongoose.Types.ObjectId();
    const pointerRecommendationId = new mongoose.Types.ObjectId();
    const assessmentResult = {
        _id: resultId,
        student: studentId,
        recommendation: pointerRecommendationId,
    };
    const linked = [
        { _id: new mongoose.Types.ObjectId(), student: studentId, assessmentResult: resultId },
        { _id: pointerRecommendationId, student: studentId, assessmentResult: null },
    ];
    let deletedRecommendationFilter;
    let deletedAttemptFilter;

    mongoose.connection.getClient = () => ({ topology: { description: { type: 'Single' } } });
    AssessmentResult.findOne = (filter) => {
        assert.equal(filter.student.toString(), studentId.toString());
        assert.equal(filter._id.toString(), resultId.toString());
        return queryResult(assessmentResult);
    };
    AssessmentResult.deleteOne = async (filter) => {
        deletedAttemptFilter = filter;
        return { deletedCount: 1 };
    };
    AIRecommendation.find = (filter) => {
        assert.equal(filter.student.toString(), studentId.toString());
        return queryResult(linked);
    };
    AIRecommendation.deleteMany = async (filter) => {
        deletedRecommendationFilter = filter;
        return { deletedCount: linked.length };
    };

    try {
        const deleted = await deleteStudentAssessmentAttempt({ studentId, assessmentResultId: resultId });
        assert.equal(deleted, true);
        assert.equal(deletedAttemptFilter._id.toString(), resultId.toString());
        assert.equal(deletedAttemptFilter.student.toString(), studentId.toString());
        assert.equal(deletedRecommendationFilter.student.toString(), studentId.toString());
        assert.equal(deletedRecommendationFilter.$or[0].assessmentResult.toString(), resultId.toString());
        assert.equal(deletedRecommendationFilter.$or[1]._id.toString(), pointerRecommendationId.toString());
    } finally {
        AssessmentResult.findOne = original.resultFindOne;
        AssessmentResult.deleteOne = original.resultDeleteOne;
        AIRecommendation.find = original.recommendationFind;
        AIRecommendation.deleteMany = original.recommendationDeleteMany;
        mongoose.connection.getClient = original.getClient;
    }
});

test('deleting an attempt uses a MongoDB transaction when the connected topology supports it', async () => {
    const original = {
        resultFindOne: AssessmentResult.findOne,
        resultDeleteOne: AssessmentResult.deleteOne,
        recommendationDeleteMany: AIRecommendation.deleteMany,
        getClient: mongoose.connection.getClient,
        startSession: mongoose.startSession,
    };
    const studentId = new mongoose.Types.ObjectId();
    const resultId = new mongoose.Types.ObjectId();
    const assessmentResult = { _id: resultId, recommendation: null };
    let transactionCalls = 0;
    let sessionEnded = false;
    const session = {
        async withTransaction(callback) {
            transactionCalls += 1;
            await callback();
        },
        async endSession() { sessionEnded = true; },
    };

    mongoose.connection.getClient = () => ({ topology: { description: { type: 'ReplicaSetWithPrimary' } } });
    mongoose.startSession = async () => session;
    AssessmentResult.findOne = () => queryResult(assessmentResult);
    AIRecommendation.deleteMany = async () => ({ deletedCount: 1 });
    AssessmentResult.deleteOne = async () => ({ deletedCount: 1 });

    try {
        const deleted = await deleteStudentAssessmentAttempt({ studentId, assessmentResultId: resultId });
        assert.equal(deleted, true);
        assert.equal(transactionCalls, 1);
        assert.equal(sessionEnded, true);
    } finally {
        AssessmentResult.findOne = original.resultFindOne;
        AssessmentResult.deleteOne = original.resultDeleteOne;
        AIRecommendation.deleteMany = original.recommendationDeleteMany;
        mongoose.connection.getClient = original.getClient;
        mongoose.startSession = original.startSession;
    }
});

test('recommendation analysis keeps every suitable database faculty beyond five', async () => {
    const original = {
        facultyFind: Faculty.find,
        generateContent: genAI.models.generateContent,
    };
    const ids = Array.from({ length: 7 }, () => new mongoose.Types.ObjectId());
    const faculties = ids.map((id, index) => ({
        _id: id,
        name: `Faculty ${index + 1}`,
        description: `Active faculty ${index + 1}`,
        department: {
            name: `Department ${index + 1}`,
            university: { name: `University ${index + 1}`, location: { country: 'Somaliland' } },
        },
    }));
    const questions = [{
        _id: new mongoose.Types.ObjectId(),
        category: 'RIASEC',
        questionType: 'TEXT',
        question: 'What fields interest you?',
        options: [],
    }];
    const answers = [{ question: questions[0]._id, selectedOptions: [], textAnswer: 'I am interested in several different fields.' }];
    Faculty.find = () => queryResult(faculties);
    genAI.models.generateContent = async () => ({
        text: JSON.stringify({
            analysis: 'The assessment supports several fields.',
            scores: groundedScores(questions[0]._id, answers[0].textAnswer),
            facultyRecommendations: ids.map((id, index) => ({
                facultyId: id.toString(),
                reason: `The student's answers support faculty ${index + 1}.`,
            })),
        }),
    });

    try {
        const studentId = new mongoose.Types.ObjectId();
        const assessmentResult = {
            _id: new mongoose.Types.ObjectId(),
            assessment: new mongoose.Types.ObjectId(),
            student: studentId,
            answers,
        };
        const analysis = await analyzeAssessment({
            assessmentResult,
            studentId,
            questions,
        });
        assert.equal(analysis.recommendedFaculties.length, 7);
        assert.deepEqual(
            analysis.recommendedFaculties.map((entry) => entry.faculty.toString()),
            ids.map((id) => id.toString()),
        );
        assert.ok(analysis.recommendedFaculties.every((entry) => entry.offeringFaculties.length === 1));
    } finally {
        Faculty.find = original.facultyFind;
        genAI.models.generateContent = original.generateContent;
    }
});

test('students can generate preserved recommendation sets from their own completed attempts only', async () => {
    const original = {
        resultFindOne: AssessmentResult.findOne,
        questionFind: AssessmentQuestion.find,
        facultyFind: Faculty.find,
        recommendationCreate: AIRecommendation.create,
        recommendationFindOne: AIRecommendation.findOne,
        generateContent: genAI.models.generateContent,
    };
    const studentId = new mongoose.Types.ObjectId();
    const otherStudentId = new mongoose.Types.ObjectId();
    const question = {
        _id: new mongoose.Types.ObjectId(),
        category: 'RIASEC',
        questionType: 'TEXT',
        question: 'What fields interest you?',
        options: [],
    };
    const results = [1, 2].map(() => ({
        _id: new mongoose.Types.ObjectId(),
        assessment: new mongoose.Types.ObjectId(),
        student: studentId,
        status: 'COMPLETED',
        answers: [{ question: question._id, selectedOptions: [], textAnswer: 'I enjoy both science and art.' }],
        riasecScores: {},
        sectionScores: {},
    }));
    const recommendations = [];

    AssessmentResult.findOne = (filter) => queryResult(results.find((result) =>
        result._id.toString() === filter._id.toString() && result.student.toString() === filter.student.toString()
    ) || null);
    AssessmentQuestion.find = async () => [question];
    Faculty.find = () => queryResult([]);
    AIRecommendation.create = async (document) => {
        const recommendation = { ...document, _id: new mongoose.Types.ObjectId() };
        recommendations.push(recommendation);
        return recommendation;
    };
    AIRecommendation.findOne = (filter) => queryResult(recommendations.find((recommendation) =>
        recommendation._id.toString() === filter._id.toString() && recommendation.student.toString() === filter.student.toString()
    ) || null);
    genAI.models.generateContent = async () => ({
        text: JSON.stringify({
            analysis: 'Your answers support more than one area of study.',
            scores: groundedScores(question._id, 'I enjoy both science and art.'),
            facultyRecommendations: [],
        }),
    });

    try {
        for (const result of results) {
            const response = responseRecorder();
            await generateAIRecommendation({
                user: { id: studentId },
                params: { assessmentResultId: result._id.toString() },
            }, response);
            assert.equal(response.statusCode, 201);
            assert.equal(response.body.data.recommendation.assessmentResult.toString(), result._id.toString());
        }

        const anotherSet = responseRecorder();
        await generateAIRecommendation({
            user: { id: studentId },
            params: { assessmentResultId: results[0]._id.toString() },
        }, anotherSet);
        assert.equal(anotherSet.statusCode, 201);
        assert.equal(recommendations.length, 3);
        assert.deepEqual(
            recommendations.map((recommendation) => recommendation.assessmentResult.toString()),
            [results[0]._id, results[1]._id, results[0]._id].map((id) => id.toString()),
        );

        const unauthorized = responseRecorder();
        await generateAIRecommendation({
            user: { id: otherStudentId },
            params: { assessmentResultId: results[0]._id.toString() },
        }, unauthorized);
        assert.equal(unauthorized.statusCode, 404);
        assert.equal(recommendations.length, 3);
        assert.equal(results[0].status, 'COMPLETED');
        assert.equal(results[1].status, 'COMPLETED');
    } finally {
        AssessmentResult.findOne = original.resultFindOne;
        AssessmentQuestion.find = original.questionFind;
        Faculty.find = original.facultyFind;
        AIRecommendation.create = original.recommendationCreate;
        AIRecommendation.findOne = original.recommendationFindOne;
        genAI.models.generateContent = original.generateContent;
    }
});

test('different completed attempts keep their own answer-specific recommendation records', async () => {
    const originals = {
        resultFindOne: AssessmentResult.findOne,
        questionFind: AssessmentQuestion.find,
        facultyFind: Faculty.find,
        recommendationCreate: AIRecommendation.create,
        recommendationFindOne: AIRecommendation.findOne,
        generateContent: genAI.models.generateContent,
    };
    const studentId = new mongoose.Types.ObjectId();
    const assessmentId = new mongoose.Types.ObjectId();
    const question = {
        _id: new mongoose.Types.ObjectId(),
        assessment: assessmentId,
        category: 'RIASEC',
        questionType: 'TEXT',
        question: 'What fields interest you?',
        options: [],
    };
    const attemptAnswers = [
        'I enjoy construction, building design, and planning infrastructure.',
        'I enjoy coding software, programming, and solving technical problems.',
    ];
    const attempts = attemptAnswers.map((textAnswer) => ({
        _id: new mongoose.Types.ObjectId(),
        assessment: assessmentId,
        student: studentId,
        status: 'COMPLETED',
        answers: [{ question: question._id, selectedOptions: [], textAnswer }],
        riasecScores: {},
        sectionScores: {},
    }));
    const facultyIds = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
    const faculties = facultyIds.map((id, index) => ({
        _id: id,
        name: index === 0 ? 'Faculty of Civil Engineering' : 'Faculty of Software Engineering',
        description: `Faculty for attempt ${index + 1}`,
        department: {
            name: `Department ${index + 1}`,
            university: { name: `University ${index + 1}`, location: { country: 'Somaliland' } },
        },
    }));
    const recommendations = [];
    let generation = 0;

    AssessmentResult.findOne = (filter) => queryResult(attempts.find((attempt) =>
        attempt._id.toString() === filter._id.toString() && attempt.student.toString() === filter.student.toString()
    ) || null);
    AssessmentQuestion.find = async () => [question];
    Faculty.find = () => queryResult(faculties);
    AIRecommendation.create = async (document) => {
        const recommendation = { ...document, _id: new mongoose.Types.ObjectId() };
        recommendations.push(recommendation);
        return recommendation;
    };
    AIRecommendation.findOne = (filter) => queryResult(recommendations.find((recommendation) =>
        recommendation._id.toString() === filter._id.toString() && recommendation.student.toString() === filter.student.toString()
    ) || null);
    genAI.models.generateContent = async () => {
        const index = generation++;
        const answer = attemptAnswers[Math.min(index, 1)];
        const facultyId = facultyIds[Math.min(index, 1)];
        return {
            text: JSON.stringify({
                analysis: `Assessment analysis for attempt ${index + 1}.`,
                scores: groundedScores(question._id, answer),
                facultyRecommendations: [{
                    facultyId: facultyId.toString(),
                    reason: `Grounded in this attempt's answer: ${answer}`,
                }],
            }),
        };
    };

    try {
        for (const attempt of attempts) {
            const response = responseRecorder();
            await generateAIRecommendation({
                user: { id: studentId },
                params: { assessmentResultId: attempt._id.toString() },
            }, response);
            assert.equal(response.statusCode, 201);
        }

        assert.equal(recommendations.length, 2);
        assert.deepEqual(
            recommendations.map((recommendation) => recommendation.assessmentResult.toString()),
            attempts.map((attempt) => attempt._id.toString()),
        );
        assert.deepEqual(
            recommendations.map((recommendation) => recommendation.basedOn.interests[0]),
            attemptAnswers,
        );
        assert.deepEqual(
            recommendations.map((recommendation) => recommendation.recommendedFaculties[0].faculty.toString()),
            facultyIds.map((id) => id.toString()),
        );
    } finally {
        AssessmentResult.findOne = originals.resultFindOne;
        AssessmentQuestion.find = originals.questionFind;
        Faculty.find = originals.facultyFind;
        AIRecommendation.create = originals.recommendationCreate;
        AIRecommendation.findOne = originals.recommendationFindOne;
        genAI.models.generateContent = originals.generateContent;
    }
});
