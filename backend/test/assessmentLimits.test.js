import test from 'node:test';
import assert from 'node:assert/strict';

process.env.GEMINI_API_KEY ||= 'assessment-limits-test-key';

const mongoose = (await import('mongoose')).default;
const AssessmentResult = (await import('../src/schema/assessmentResult.schema.js')).default;
const AssessmentQuestion = (await import('../src/schema/assessmentQuestion.schema.js')).default;
const AIRecommendation = (await import('../src/schema/aiRecommendation.schema.js')).default;
const Faculty = (await import('../src/schema/faculty.schema.js')).default;
const genAI = (await import('../src/config/gemini.config.js')).default;
const { createAssessmentAttempt } = await import('../src/services/assessment.service.js');
const { analyzeAssessment } = await import('../src/services/assessmentAnalysis.service.js');
const { generateAIRecommendation } = await import('../src/controllers/user/aiRecommendation.controller.js');

function queryResult(value) {
    const query = {
        select() { return query; },
        populate() { return query; },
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
            facultyRecommendations: ids.map((id, index) => ({
                facultyId: id.toString(),
                reason: `The student's answers support faculty ${index + 1}.`,
            })),
        }),
    });

    try {
        const analysis = await analyzeAssessment({
            answers,
            questions,
            riasecScores: {},
            sectionScores: {},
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
        text: JSON.stringify({ analysis: 'Your answers support more than one area of study.', facultyRecommendations: [] }),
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
