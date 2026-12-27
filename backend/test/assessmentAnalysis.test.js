import test from 'node:test';
import assert from 'node:assert/strict';

process.env.GEMINI_API_KEY ||= 'assessment-test-key';

const {
    aggregateAssessmentScores,
    createAssessmentAnalyzer,
    generateWithGeminiRetry,
} = await import('../src/services/assessmentAnalysis.service.js');
const AssessmentResult = (await import('../src/schema/assessmentResult.schema.js')).default;
const mongoose = (await import('mongoose')).default;

const dimensionKeys = [
    'REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL',
    'ACADEMIC_STRENGTH', 'PERSONAL_VALUES', 'PREFERENCES',
];

function makeAnswers() {
    const questions = [
        { _id: 'q-riasec', category: 'RIASEC', questionType: 'TEXT', question: 'What activities interest you?', options: [] },
        { _id: 'q-academic', category: 'ACADEMIC_STRENGTH', questionType: 'TEXT', question: 'What subjects and abilities are strengths?', options: [] },
        { _id: 'q-values', category: 'PERSONAL_VALUES', questionType: 'TEXT', question: 'What values matter in work?', options: [] },
        { _id: 'q-environment', category: 'PREFERENCES', questionType: 'TEXT', question: 'What environment do you prefer?', options: [] },
        { _id: 'q-responsibilities', category: 'PREFERENCES', questionType: 'TEXT', question: 'What responsibilities do you prefer?', options: [] },
    ];
    const written = [
        'I enjoy fixing bicycles, studying why plants grow, sketching original posters, tutoring younger students, organizing a team fundraiser, and keeping accurate records.',
        'I earned 88 percent in biology and enjoy solving algebra problems.',
        'Fairness and helping my community matter to me; I tutor younger students each week.',
        'I prefer a quiet study space and hands-on practice with a small team.',
        'I would like to plan projects, solve practical problems, and explain ideas to people.',
    ];
    const answers = questions.map((question, index) => ({ question: question._id, selectedOptions: [], textAnswer: written[index] }));
    return {
        questions,
        answers,
        written,
        studentId: 'student-1',
        assessmentResult: { _id: 'attempt-1', assessment: 'assessment-1', student: 'student-1', answers },
    };
}

function makeResponse(questions, { hallucinate = false, insufficient = false } = {}) {
    const quoteByKey = {
        REALISTIC: ['q-riasec', 'fixing bicycles'],
        INVESTIGATIVE: ['q-riasec', 'studying why plants grow'],
        ARTISTIC: ['q-riasec', 'sketching original posters'],
        SOCIAL: ['q-riasec', 'tutoring younger students'],
        ENTERPRISING: ['q-riasec', 'organizing a team fundraiser'],
        CONVENTIONAL: ['q-riasec', 'keeping accurate records'],
        ACADEMIC_STRENGTH: ['q-academic', 'earned 88 percent in biology'],
        PERSONAL_VALUES: ['q-values', 'Fairness and helping my community matter to me'],
        PREFERENCES: ['q-environment', 'quiet study space'],
    };
    const scores = dimensionKeys.map((key, index) => {
        const [questionId, exactQuote] = quoteByKey[key];
        const isInsufficient = insufficient && key === 'CONVENTIONAL';
        return {
            dimension: key,
            score: isInsufficient ? 50 : 42 + index * 5,
            questionId: isInsufficient ? '' : questionId,
            exactQuote: isInsufficient ? '' : hallucinate && key === 'REALISTIC' ? 'I am a surgeon' : exactQuote,
            interpretation: isInsufficient ? 'There is insufficient information; 50 is a neutral placeholder.' : `The answer supports this profile score for ${key}.`,
            confidence: isInsufficient ? 'LOW' : 'MEDIUM',
            evidenceStatus: isInsufficient ? 'INSUFFICIENT' : 'SUFFICIENT',
        };
    });
    return JSON.stringify({ analysis: 'Detailed guidance from the five written answers.', scores, facultyRecommendations: [] });
}

function customizeResponse(questions, customize) {
    const response = JSON.parse(makeResponse(questions));
    customize(response);
    return JSON.stringify(response);
}

const scoreFor = (response, dimension) => response.scores.find((score) => score.dimension === dimension);

test('five written answers produce nine evidence-backed 0–100 scores and an overall average', async () => {
    const fixture = makeAnswers();
    let request;
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async (value) => {
            request = value;
            return { text: makeResponse(fixture.questions) };
        },
        wait: async () => {},
    });

    const result = await analyze(fixture);
    assert.deepEqual(Object.keys(result.scoreDetails), dimensionKeys);
    assert.equal(Object.values(result.scoreDetails).length, 9);
    for (const detail of Object.values(result.scoreDetails)) {
        assert.ok(detail.score >= 0 && detail.score <= 100);
        assert.ok(detail.explanation);
        assert.ok(['LOW', 'MEDIUM', 'HIGH'].includes(detail.confidence));
        assert.ok(detail.evidence.length > 0);
    }
    assert.equal(result.riasecScores.REALISTIC, result.scoreDetails.REALISTIC.score);
    assert.equal(result.sectionScores.ACADEMIC_STRENGTH, result.scoreDetails.ACADEMIC_STRENGTH.score);
    assert.equal(result.totalScore, aggregateAssessmentScores(result.scoreDetails).totalScore);
    assert.equal(result.totalScore, 62);
    assert.equal(request.config.temperature, 0);
    assert.equal(request.config.responseMimeType, 'application/json');
    assert.ok(request.config.responseJsonSchema.properties.scores);
    for (const answer of fixture.written) assert.ok(request.contents.includes(answer));
    assert.ok(!request.contents.includes('scoredRiasecScores'));
});

test('insufficient evidence uses an explicit neutral placeholder and low confidence', async () => {
    const fixture = makeAnswers();
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => ({ text: makeResponse(fixture.questions, { insufficient: true }) }),
        wait: async () => {},
    });
    const result = await analyze(fixture);
    assert.equal(result.scoreDetails.CONVENTIONAL.score, 50);
    assert.equal(result.scoreDetails.CONVENTIONAL.evidenceStatus, 'INSUFFICIENT');
    assert.equal(result.scoreDetails.CONVENTIONAL.confidence, 'LOW');
    assert.equal(result.scoreDetails.CONVENTIONAL.evidence.length, 0);
});

test('empty answers produce neutral scores without treating blank text as evidence', async () => {
    const fixture = makeAnswers();
    fixture.answers.forEach((answer) => { answer.textAnswer = ''; });
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => ({
            text: customizeResponse(fixture.questions, (response) => {
                for (const score of response.scores) {
                    score.score = 50;
                    score.questionId = '';
                    score.exactQuote = '';
                    score.interpretation = 'No answer provides enough evidence for this dimension.';
                    score.confidence = 'LOW';
                    score.evidenceStatus = 'INSUFFICIENT';
                }
            }),
        }),
        wait: async () => {},
    });

    const result = await analyze(fixture);
    assert.ok(Object.values(result.scoreDetails).every((detail) => detail.score === 50));
    assert.ok(Object.values(result.scoreDetails).every((detail) => detail.evidence.length === 0));
});

test('rejects analysis when the assessment attempt is not owned by the authenticated student', async () => {
    const fixture = makeAnswers();
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => ({ text: makeResponse(fixture.questions) }),
        wait: async () => {},
    });
    await assert.rejects(analyze({ ...fixture, studentId: 'another-student' }), /authenticated student/);
});

test('rejects answers whose question is absent from the attempt snapshot', async () => {
    const fixture = makeAnswers();
    fixture.assessmentResult.questionSnapshot = [{ question: 'q-outside-attempt' }];
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => ({ text: makeResponse(fixture.questions) }),
        wait: async () => {},
    });
    await assert.rejects(analyze(fixture), /outside|linked to a question in this assessment attempt/);
});

test('rejects AI evidence that is not present in a saved answer', async () => {
    const fixture = makeAnswers();
    let calls = 0;
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => {
            calls += 1;
            return { text: makeResponse(fixture.questions, { hallucinate: true }) };
        },
        wait: async () => {},
    });
    await assert.rejects(analyze(fixture), /does not match a submitted answer/);
    assert.equal(calls, 2, 'ungrounded evidence gets one correction attempt, then is rejected');
});

test('accepts paraphrased explanations while retaining exact answer quotations', async () => {
    const fixture = makeAnswers();
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => ({
            text: customizeResponse(fixture.questions, (response) => {
                scoreFor(response, 'REALISTIC').interpretation = 'The student appears to enjoy practical, hands-on work.';
            }),
        }),
        wait: async () => {},
    });

    const result = await analyze(fixture);
    assert.equal(result.scoreDetails.REALISTIC.explanation, 'The student appears to enjoy practical, hands-on work.');
    assert.equal(result.scoreDetails.REALISTIC.evidence[0].quote, 'fixing bicycles');
});

test('repairs paraphrased evidence by asking Gemini for a verbatim citation', async () => {
    const fixture = makeAnswers();
    let calls = 0;
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => {
            calls += 1;
            const text = customizeResponse(fixture.questions, (response) => {
                if (calls === 1) scoreFor(response, 'REALISTIC').exactQuote = 'repairing bicycles';
                scoreFor(response, 'REALISTIC').interpretation = 'The student likes hands-on mechanical tasks.';
            });
            return { text };
        },
        wait: async () => {},
    });

    const result = await analyze(fixture);
    assert.equal(calls, 2);
    assert.equal(result.scoreDetails.REALISTIC.evidence[0].quote, 'fixing bicycles');
    assert.equal(result.scoreDetails.REALISTIC.explanation, 'The student likes hands-on mechanical tasks.');
});

test('rejects evidence attached to a different question even when that question has a valid quote', async () => {
    const fixture = makeAnswers();
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => ({
            text: customizeResponse(fixture.questions, (response) => {
                scoreFor(response, 'REALISTIC').exactQuote = 'earned 88 percent in biology';
            }),
        }),
        wait: async () => {},
    });
    await assert.rejects(analyze(fixture), /does not match a submitted answer/);
});

test('rejects missing evidence for a score marked as supported', async () => {
    const fixture = makeAnswers();
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => ({
            text: customizeResponse(fixture.questions, (response) => {
                scoreFor(response, 'REALISTIC').exactQuote = '';
            }),
        }),
        wait: async () => {},
    });
    await assert.rejects(analyze(fixture), /does not match a submitted answer/);
});

test('rejects a missing evidence field after one correction attempt', async () => {
    const fixture = makeAnswers();
    let calls = 0;
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => {
            calls += 1;
            return {
                text: customizeResponse(fixture.questions, (response) => {
                    delete scoreFor(response, 'REALISTIC').exactQuote;
                }),
            };
        },
        wait: async () => {},
    });
    await assert.rejects(analyze(fixture), /does not match a submitted answer/);
    assert.equal(calls, 2);
});

test('matches Somali quotations without translating or losing their source text', async () => {
    const fixture = makeAnswers();
    fixture.written[0] += ' Waxaan jeclahay dayactirka baaskiillada.';
    fixture.answers[0].textAnswer = fixture.written[0];
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => ({
            text: customizeResponse(fixture.questions, (response) => {
                scoreFor(response, 'REALISTIC').exactQuote = 'DAYACTIRKA, baaskiillada';
            }),
        }),
        wait: async () => {},
    });

    const result = await analyze(fixture);
    assert.equal(result.scoreDetails.REALISTIC.evidence[0].quote, 'dayactirka baaskiillada');
});

test('rejects evidence whose words do not occur in the cited answer', async () => {
    const fixture = makeAnswers();
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => ({
            text: customizeResponse(fixture.questions, (response) => {
                scoreFor(response, 'REALISTIC').exactQuote = 'I have extensive engineering experience';
            }),
        }),
        wait: async () => {},
    });
    await assert.rejects(analyze(fixture), /does not match a submitted answer/);
});

test('retries transient Gemini 429 and 503 errors with backoff', async () => {
    const delays = [];
    let calls = 0;
    const value = await generateWithGeminiRetry(async () => {
        calls += 1;
        if (calls === 1) throw { status: 429 };
        if (calls === 2) throw { status: 503 };
        return 'ok';
    }, async (delay) => delays.push(delay));
    assert.equal(value, 'ok');
    assert.equal(calls, 3);
    assert.deepEqual(delays, [500, 1000]);
});

test('Mongoose result schema validates and serializes all nine explanations and evidence', async () => {
    const fixture = makeAnswers();
    const analyze = createAssessmentAnalyzer({
        facultyProvider: async () => [],
        generateContent: async () => ({ text: makeResponse(fixture.questions) }),
        wait: async () => {},
    });
    const result = await analyze(fixture);
    const document = new AssessmentResult({
        student: new mongoose.Types.ObjectId(),
        answers: fixture.answers.map((answer) => ({ ...answer, question: new mongoose.Types.ObjectId() })),
        status: 'COMPLETED',
        riasecScores: result.riasecScores,
        sectionScores: result.sectionScores,
        scoreDetails: result.scoreDetails,
        assessmentVersion: 'CURRENT',
        totalScore: result.totalScore,
        aiAnalysis: result.aiAnalysis,
        analysisStatus: 'SUCCEEDED',
    });
    await assert.doesNotReject(document.validate());
    const roundTrip = new AssessmentResult(document.toObject());
    assert.equal(roundTrip.scoreDetails.REALISTIC.score, result.scoreDetails.REALISTIC.score);
    assert.equal(roundTrip.scoreDetails.REALISTIC.evidence[0].quote, 'fixing bicycles');
    assert.equal(roundTrip.scoreDetails.PREFERENCES.confidence, 'MEDIUM');
});
