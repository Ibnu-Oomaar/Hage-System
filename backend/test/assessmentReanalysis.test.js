import test from 'node:test';
import assert from 'node:assert/strict';

process.env.GEMINI_API_KEY ||= 'assessment-test-key';

const mongoose = (await import('mongoose')).default;
const Assessment = (await import('../src/schema/assessment.schema.js')).default;
const AssessmentResult = (await import('../src/schema/assessmentResult.schema.js')).default;
const AssessmentQuestion = (await import('../src/schema/assessmentQuestion.schema.js')).default;
const AIRecommendation = (await import('../src/schema/aiRecommendation.schema.js')).default;
const Faculty = (await import('../src/schema/faculty.schema.js')).default;
const genAI = (await import('../src/config/gemini.config.js')).default;
const {
    completeAssessment,
    getAssessmentResultById,
    reanalyzeAssessment,
} = await import('../src/controllers/user/assessmentResult.controller.js');

const scoreKeys = [
    'REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL',
    'ACADEMIC_STRENGTH', 'PERSONAL_VALUES', 'PREFERENCES',
];

const scoreFor = (response, dimension) => response.scores.find((score) => score.dimension === dimension);

function makeFixture() {
    const ids = Array.from({ length: 5 }, () => new mongoose.Types.ObjectId());
    const questions = [
        { _id: ids[0], category: 'RIASEC', questionType: 'TEXT', question: 'What activities interest you?', options: [] },
        { _id: ids[1], category: 'ACADEMIC_STRENGTH', questionType: 'TEXT', question: 'What academic strengths do you have?', options: [] },
        { _id: ids[2], category: 'PERSONAL_VALUES', questionType: 'TEXT', question: 'What values matter to you?', options: [] },
        { _id: ids[3], category: 'PREFERENCES', questionType: 'TEXT', question: 'What learning environment do you prefer?', options: [] },
        { _id: ids[4], category: 'PREFERENCES', questionType: 'TEXT', question: 'What work responsibilities do you prefer?', options: [] },
    ];
    const textAnswers = [
        'I enjoy repairing bicycles, investigating science questions, sketching designs, helping others, leading projects, and organizing records.',
        'I earned 88 percent in biology and solve algebra problems confidently.',
        'Fairness matters to me and I volunteer to tutor younger students.',
        'I prefer quiet study and hands-on practice with a small team.',
        'I like planning projects and explaining ideas to people.',
    ];
    const answers = questions.map((question, index) => ({
        question: question._id,
        selectedOptions: [],
        textAnswer: textAnswers[index],
    }));
    const quotes = [
        [ids[0].toString(), 'repairing bicycles'],
        [ids[0].toString(), 'investigating science questions'],
        [ids[0].toString(), 'sketching designs'],
        [ids[0].toString(), 'helping others'],
        [ids[0].toString(), 'leading projects'],
        [ids[0].toString(), 'organizing records'],
        [ids[1].toString(), 'earned 88 percent in biology'],
        [ids[2].toString(), 'Fairness matters to me'],
        [ids[3].toString(), 'quiet study'],
    ];
    const scores = scoreKeys.map((key, index) => ({
        dimension: key,
        score: 55 + index * 3,
        questionId: quotes[index][0],
        exactQuote: quotes[index][1],
        interpretation: `Evidence supports ${key}.`,
        confidence: 'MEDIUM',
        evidenceStatus: 'SUFFICIENT',
    }));
    const responseText = JSON.stringify({
        analysis: 'Detailed AI analysis based on the saved answers.',
        scores,
        facultyRecommendations: [],
    });
    const studentId = new mongoose.Types.ObjectId();
    const result = new AssessmentResult({
        _id: new mongoose.Types.ObjectId(),
        assessment: new mongoose.Types.ObjectId(),
        resultSlug: `student-assessment-${new mongoose.Types.ObjectId().toString().slice(-8)}`,
        student: studentId,
        answers,
        status: 'COMPLETED',
        assessmentVersion: 'CURRENT',
        totalScore: 0,
        aiAnalysis: 'Previous analysis',
    });
    return { answers, questions, responseText, result, studentId };
}

function queryResult(value) {
    const query = {
        populate() { return query; },
        select() { return query; },
        sort() { return query; },
        lean() { return query; },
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

function withModelStubs(fixture, generateContent, run) {
    const original = {
        assessmentFindOne: Assessment.findOne,
        assessmentFindById: Assessment.findById,
        assessmentFind: Assessment.find,
        assessmentUpdateMany: AssessmentResult.updateMany,
        questionUpdateMany: AssessmentQuestion.updateMany,
        resultFindOne: AssessmentResult.findOne,
        resultCreate: AssessmentResult.create,
        questionFind: AssessmentQuestion.find,
        recommendationFindOne: AIRecommendation.findOne,
        recommendationCreate: AIRecommendation.create,
        facultyFind: Faculty.find,
        generateContent: genAI.models.generateContent,
    };
    let resultFindCalls = 0;
    let resultCreates = 0;
    let recommendation = null;
    let recommendationCreates = 0;
    let resultSaves = 0;
    const originalSave = fixture.result.save;
    fixture.result.save = async function save() { resultSaves += 1; return this; };

    AssessmentResult.findOne = (filter) => {
        resultFindCalls += 1;
        if (fixture.attempts) {
            const attempt = fixture.attempts.find((item) =>
                item._id.toString() === filter?._id?.toString() &&
                item.student.toString() === filter?.student?.toString()
            );
            return queryResult(attempt || null);
        }
        return queryResult(fixture.result);
    };
    AssessmentResult.create = async () => { resultCreates += 1; throw new Error('Reanalysis must not create a new assessment result.'); };
    Assessment.findOne = async () => ({
        _id: fixture.result.assessment,
        slug: 'student-assessment',
        publicationStatus: 'PUBLISHED',
        accessStatus: 'OPEN',
    });
    Assessment.findById = () => queryResult({
        _id: fixture.result.assessment,
        slug: 'student-assessment',
        title: 'Student assessment',
    });
    Assessment.find = () => queryResult([]);
    AssessmentResult.updateMany = async () => ({ acknowledged: true });
    AssessmentQuestion.updateMany = async () => ({ acknowledged: true });
    AssessmentQuestion.find = () => queryResult(fixture.questions);
    AIRecommendation.findOne = (filter) => {
        if (fixture.recommendations) {
            const match = fixture.recommendations.find((item) =>
                (!filter._id || item._id.toString() === filter._id.toString()) &&
                (!filter.student || item.student.toString() === filter.student.toString()) &&
                (filter.assessmentResult === undefined ||
                    (filter.assessmentResult === null ? item.assessmentResult == null :
                        item.assessmentResult?.toString() === filter.assessmentResult.toString()))
            );
            return queryResult(match || null);
        }
        return queryResult(recommendation);
    };
    AIRecommendation.create = async (document) => {
        recommendationCreates += 1;
        recommendation = { ...document, _id: new mongoose.Types.ObjectId(), save: async () => recommendation };
        if (fixture.recommendations) fixture.recommendations.push(recommendation);
        return recommendation;
    };
    Faculty.find = () => {
        const query = {
            select() { return query; },
            populate() { return query; },
            then(resolve, reject) { return Promise.resolve([]).then(resolve, reject); },
        };
        return query;
    };
    genAI.models.generateContent = generateContent;

    return Promise.resolve()
        .then(run)
        .finally(() => {
            fixture.result.save = originalSave;
            Assessment.findOne = original.assessmentFindOne;
            Assessment.findById = original.assessmentFindById;
            Assessment.find = original.assessmentFind;
            AssessmentResult.updateMany = original.assessmentUpdateMany;
            AssessmentQuestion.updateMany = original.questionUpdateMany;
            AssessmentResult.findOne = original.resultFindOne;
            AssessmentResult.create = original.resultCreate;
            AssessmentQuestion.find = original.questionFind;
            AIRecommendation.findOne = original.recommendationFindOne;
            AIRecommendation.create = original.recommendationCreate;
            Faculty.find = original.facultyFind;
            genAI.models.generateContent = original.generateContent;
        })
        .then(() => ({
            get resultFindCalls() { return resultFindCalls; },
            get resultCreates() { return resultCreates; },
            get recommendationCreates() { return recommendationCreates; },
            get resultSaves() { return resultSaves; },
        }));
}

test('completed result can be reanalyzed through the student API without changing answers or creating another result', async () => {
    const fixture = makeFixture();
    const savedAnswers = JSON.stringify(fixture.result.answers);
    const result = await withModelStubs(
        fixture,
        async () => ({ text: fixture.responseText }),
        async () => {
            const response = responseRecorder();
            await reanalyzeAssessment({ user: { id: fixture.studentId }, params: { assessmentId: fixture.result._id.toString() } }, response);
            assert.equal(response.statusCode, 200);
            assert.equal(response.body.data.assessmentResult._id.toString(), fixture.result._id.toString());
            assert.equal(response.body.data.assessmentResult.totalScore, 67);
            assert.equal(response.body.data.assessmentResult.scoreDetails.REALISTIC.evidence[0].quote, 'repairing bicycles');
            assert.equal(response.body.data.assessmentResult.analysisStatus, 'SUCCEEDED');
            assert.equal(JSON.stringify(fixture.result.answers), savedAnswers);

            const resultResponse = responseRecorder();
            await getAssessmentResultById({ user: { id: fixture.studentId }, params: { assessmentId: fixture.result._id.toString() } }, resultResponse);
            assert.equal(resultResponse.statusCode, 200);
            assert.equal(resultResponse.body.data.assessmentResult.scoreDetails.PREFERENCES.score, 79);

            const responseAgain = responseRecorder();
            await reanalyzeAssessment({ user: { id: fixture.studentId }, params: { assessmentId: fixture.result._id.toString() } }, responseAgain);
            assert.equal(responseAgain.statusCode, 200);
        },
    );
    assert.equal(result.recommendationCreates, 1);
    assert.equal(result.resultFindCalls, 5);
    assert.equal(result.resultCreates, 0);
    assert.equal(result.resultSaves, 2);
});

test('viewing each attempt resolves its own recommendation even when result pointers are stale', async () => {
    const fixture = makeFixture();
    const firstId = new mongoose.Types.ObjectId();
    const secondId = new mongoose.Types.ObjectId();
    const sharedPointerId = new mongoose.Types.ObjectId();
    const firstAttempt = new AssessmentResult({
        _id: firstId,
        assessment: fixture.result.assessment,
        student: fixture.studentId,
        resultSlug: 'student-assessment-attempt-one',
        recommendation: sharedPointerId,
        status: 'COMPLETED',
        answers: [],
    });
    const secondAttempt = new AssessmentResult({
        _id: secondId,
        assessment: fixture.result.assessment,
        student: fixture.studentId,
        resultSlug: 'student-assessment-attempt-two',
        recommendation: sharedPointerId,
        status: 'COMPLETED',
        answers: [],
    });
    const firstRecommendation = {
        _id: new mongoose.Types.ObjectId(),
        student: fixture.studentId,
        assessmentResult: firstId,
        tag: 'first attempt recommendation',
        recommendedFaculties: [],
    };
    const secondRecommendation = {
        _id: sharedPointerId,
        student: fixture.studentId,
        assessmentResult: secondId,
        tag: 'second attempt recommendation',
        recommendedFaculties: [],
    };
    fixture.result = firstAttempt;
    fixture.attempts = [firstAttempt, secondAttempt];
    fixture.recommendations = [firstRecommendation, secondRecommendation];

    await withModelStubs(fixture, async () => ({ text: fixture.responseText }), async () => {
        for (const [attempt, expectedRecommendation] of [
            [firstAttempt, firstRecommendation],
            [secondAttempt, secondRecommendation],
            [firstAttempt, firstRecommendation],
            [secondAttempt, secondRecommendation],
        ]) {
            const response = responseRecorder();
            await getAssessmentResultById({
                user: { id: fixture.studentId },
                params: { assessmentId: attempt._id.toString() },
            }, response);
            assert.equal(response.statusCode, 200);
            assert.equal(
                response.body.data.assessmentResult.recommendation._id.toString(),
                expectedRecommendation._id.toString(),
            );
        }

        const unauthorized = responseRecorder();
        await getAssessmentResultById({
            user: { id: new mongoose.Types.ObjectId() },
            params: { assessmentId: firstAttempt._id.toString() },
        }, unauthorized);
        assert.equal(unauthorized.statusCode, 404);
    });

    assert.equal(firstAttempt.recommendation.toString(), sharedPointerId.toString());
    assert.equal(secondAttempt.recommendation.toString(), sharedPointerId.toString());
});

test('reanalyzing an attempt does not update a recommendation linked to another attempt', async () => {
    const fixture = makeFixture();
    const otherAttemptId = new mongoose.Types.ObjectId();
    const otherRecommendation = {
        _id: new mongoose.Types.ObjectId(),
        student: fixture.studentId,
        assessmentResult: otherAttemptId,
        aiExplanation: 'Saved recommendations for another attempt.',
        recommendedFaculties: [],
    };
    fixture.result.recommendation = otherRecommendation._id;
    fixture.recommendations = [otherRecommendation];
    const originalExplanation = otherRecommendation.aiExplanation;

    const result = await withModelStubs(
        fixture,
        async () => ({ text: fixture.responseText }),
        async () => {
            const response = responseRecorder();
            await reanalyzeAssessment({
                user: { id: fixture.studentId },
                params: { assessmentId: fixture.result._id.toString() },
            }, response);
            assert.equal(response.statusCode, 200);
            assert.equal(fixture.result.recommendation.toString() === otherRecommendation._id.toString(), false);
            assert.equal(otherRecommendation.aiExplanation, originalExplanation);
        },
    );

    assert.equal(result.recommendationCreates, 1);
    assert.equal(fixture.recommendations.length, 2);
    assert.equal(fixture.recommendations[1].assessmentResult.toString(), fixture.result._id.toString());
});

test('initial completion retries paraphrased evidence, saves results, and keeps submitted answers', async () => {
    const fixture = makeFixture();
    fixture.result.status = 'IN_PROGRESS';
    fixture.result.questionSnapshot = fixture.questions.map((question) => ({
        question: question._id,
        prompt: question.question,
        category: question.category,
        questionType: question.questionType,
        options: [],
        isRequired: true,
        order: 0,
    }));
    const savedAnswers = JSON.stringify(fixture.result.answers);
    let generateCalls = 0;
    const result = await withModelStubs(
        fixture,
        async () => {
            generateCalls += 1;
            if (generateCalls === 1) {
                const invalid = JSON.parse(fixture.responseText);
                scoreFor(invalid, 'REALISTIC').exactQuote = 'working on bicycles';
                return { text: JSON.stringify(invalid) };
            }
            return { text: fixture.responseText };
        },
        async () => {
            const response = responseRecorder();
            await completeAssessment({
                user: { id: fixture.studentId },
                params: { assessmentId: fixture.result._id.toString() },
            }, response);
            assert.equal(response.statusCode, 200);
            assert.equal(response.body.data.assessmentResult.status, 'COMPLETED');
            assert.equal(response.body.data.assessmentResult.scoreDetails.REALISTIC.evidence[0].quote, 'repairing bicycles');
            assert.equal(JSON.stringify(fixture.result.answers), savedAnswers);
        },
    );

    assert.equal(generateCalls, 2);
    assert.equal(result.resultSaves, 1);
    assert.equal(result.resultCreates, 0);
});

test('Gemini failure preserves prior completed analysis and all saved answers', async () => {
    const fixture = makeFixture();
    fixture.result.scoreDetails = { REALISTIC: { score: 73, explanation: 'Prior valid score.', evidence: [], confidence: 'HIGH', evidenceStatus: 'LIMITED' } };
    const savedAnswers = JSON.stringify(fixture.result.answers);
    const logError = console.error;
    console.error = () => {};
    let result;
    try {
        result = await withModelStubs(
            fixture,
            async () => { throw Object.assign(new Error('invalid request'), { status: 400 }); },
            async () => {
                const response = responseRecorder();
                await reanalyzeAssessment({ user: { id: fixture.studentId }, params: { assessmentId: fixture.result._id.toString() } }, response);
                assert.equal(response.statusCode, 502);
                assert.equal(fixture.result.aiAnalysis, 'Previous analysis');
                assert.equal(fixture.result.scoreDetails.REALISTIC.score, 73);
                assert.equal(JSON.stringify(fixture.result.answers), savedAnswers);
            },
        );
    } finally {
        console.error = logError;
    }
    assert.equal(result.resultSaves, 0);
    assert.equal(result.recommendationCreates, 0);
});
