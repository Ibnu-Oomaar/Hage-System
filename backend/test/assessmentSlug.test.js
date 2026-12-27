import test from 'node:test';
import assert from 'node:assert/strict';

const Assessment = (await import('../src/schema/assessment.schema.js')).default;
const AssessmentResult = (await import('../src/schema/assessmentResult.schema.js')).default;
const AssessmentQuestion = (await import('../src/schema/assessmentQuestion.schema.js')).default;
const {
    createAssessmentResultSlug,
    ensureAssessmentResultSlug,
    ensureCurrentAssessment,
} = await import('../src/services/assessment.service.js');

test('assessment title normalization creates readable lowercase slugs', async () => {
    const originalExists = Assessment.exists;
    Assessment.exists = async () => false;

    try {
        const assessment = new Assessment({ title: 'Student Career Guidance: Hargeysa!' });
        await assessment.validate();
        assert.equal(assessment.slug, 'student-career-guidance-hargeysa');
    } finally {
        Assessment.exists = originalExists;
    }
});

test('duplicate assessment names receive a safe numeric suffix', async () => {
    const originalExists = Assessment.exists;
    Assessment.exists = async ({ slug }) => slug === 'student-career-guidance';

    try {
        const assessment = new Assessment({ title: 'Student Career Guidance' });
        await assessment.validate();
        assert.equal(assessment.slug, 'student-career-guidance-2');
    } finally {
        Assessment.exists = originalExists;
    }
});

test('renaming an assessment regenerates its slug and avoids another record', async () => {
    const originalExists = Assessment.exists;
    Assessment.exists = async ({ slug }) => slug === 'career-guidance';

    try {
        const assessment = new Assessment({ title: 'Old title', slug: 'old-title' });
        assessment.$isNew = false;
        assessment.title = 'Career Guidance';
        await assessment.validate();
        assert.equal(assessment.slug, 'career-guidance-2');
    } finally {
        Assessment.exists = originalExists;
    }
});

test('result URLs use a readable assessment slug prefix and remain distinct from Mongo IDs', async () => {
    const originalExists = AssessmentResult.exists;
    AssessmentResult.exists = async () => false;

    try {
        const resultSlug = await createAssessmentResultSlug('student-career-guidance');
        assert.match(resultSlug, /^student-career-guidance-[a-f\d]{12}$/);
        assert.doesNotMatch(resultSlug, /^[a-f\d]{24}$/i);

        let saves = 0;
        const result = {
            resultSlug: null,
            async save() { saves += 1; },
        };
        const assessment = { slug: 'student-career-guidance' };
        const first = await ensureAssessmentResultSlug(result, assessment);
        const second = await ensureAssessmentResultSlug(result, assessment);
        assert.equal(first, second);
        assert.equal(saves, 1);
    } finally {
        AssessmentResult.exists = originalExists;
    }
});

test('assessment and result relationships continue to use MongoDB ObjectIds', () => {
    assert.equal(Assessment.schema.path('slug').isRequired, true);
    assert.equal(Assessment.schema.path('slug').options.unique, true);
    assert.equal(AssessmentResult.schema.path('assessment').instance, 'ObjectId');
    assert.equal(AssessmentResult.schema.path('assessment').options.ref, 'Assessment');
    assert.equal(AssessmentResult.schema.path('resultSlug').options.unique, true);
});

test('legacy assessment slug backfill preserves the existing MongoDB ID', async () => {
    const originals = {
        assessmentFindOne: Assessment.findOne,
        assessmentFind: Assessment.find,
        assessmentExists: Assessment.exists,
        questionUpdateMany: AssessmentQuestion.updateMany,
        resultUpdateMany: AssessmentResult.updateMany,
    };
    const originalId = new Assessment()._id;
    const legacyAssessment = new Assessment({
        _id: originalId,
        key: 'student-assessment',
        title: 'Student Career Guidance',
    });
    legacyAssessment.$isNew = false;
    legacyAssessment.save = async function saveInMemory() {
        await this.validate();
        return this;
    };

    Assessment.findOne = async () => legacyAssessment;
    Assessment.find = () => ({ sort: async () => [legacyAssessment] });
    Assessment.exists = async () => false;
    AssessmentQuestion.updateMany = async () => ({});
    AssessmentResult.updateMany = async () => ({});

    try {
        const assessment = await ensureCurrentAssessment();
        assert.equal(assessment._id.toString(), originalId.toString());
        assert.equal(assessment.slug, 'student-career-guidance');
    } finally {
        Assessment.findOne = originals.assessmentFindOne;
        Assessment.find = originals.assessmentFind;
        Assessment.exists = originals.assessmentExists;
        AssessmentQuestion.updateMany = originals.questionUpdateMany;
        AssessmentResult.updateMany = originals.resultUpdateMany;
    }
});
