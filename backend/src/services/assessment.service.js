import Assessment from '../schema/assessment.schema.js';
import AssessmentQuestion from '../schema/assessmentQuestion.schema.js';
import AssessmentResult from '../schema/assessmentResult.schema.js';
import { randomBytes } from 'node:crypto';
import { uniqueSlugFor } from '../utils/slug.js';

const CURRENT_ASSESSMENT_KEY = 'student-assessment';
const REQUIRED_SECTIONS = ['RIASEC', 'ACADEMIC_STRENGTH', 'PERSONAL_VALUES', 'PREFERENCES'];
const RIASEC_DIMENSIONS = ['REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL'];

export async function ensureCurrentAssessment() {
    let assessment = await Assessment.findOne({ key: CURRENT_ASSESSMENT_KEY });

    if (!assessment) {
        try {
            assessment = await Assessment.create({ key: CURRENT_ASSESSMENT_KEY });
        } catch (error) {
            if (error.code !== 11000) throw error;
            assessment = await Assessment.findOne({ key: CURRENT_ASSESSMENT_KEY });
        }
    }

    if (!assessment) {
        throw new Error('The current assessment could not be loaded.');
    }

    // Backfill legacy records in place. Saving preserves every MongoDB _id and
    // lets the schema hook choose a unique slug from each record's title.
    const assessmentsWithoutSlug = await Assessment.find({
        $or: [{ slug: null }, { slug: { $exists: false } }, { slug: '' }],
    }).sort({ _id: 1 });
    for (const legacyAssessment of assessmentsWithoutSlug) {
        await legacyAssessment.save();
    }
    if (!assessment.slug) {
        assessment = await Assessment.findOne({ key: CURRENT_ASSESSMENT_KEY });
    }

    await Promise.all([
        AssessmentQuestion.updateMany(
            { $or: [{ assessment: null }, { assessment: { $exists: false } }] },
            { $set: { assessment: assessment._id } }
        ),
        AssessmentResult.updateMany(
            { $or: [{ assessment: null }, { assessment: { $exists: false } }] },
            { $set: { assessment: assessment._id } }
        ),
    ]);

    return assessment;
}

export async function createAssessmentResultSlug(assessmentSlug) {
    const prefix = assessmentSlug || 'assessment';
    for (let attempt = 0; attempt < 10; attempt += 1) {
        const candidate = `${prefix}-${randomBytes(6).toString('hex')}`;
        if (!(await AssessmentResult.exists({ resultSlug: candidate }))) return candidate;
    }
    throw new Error('Could not create a unique assessment result URL.');
}

export async function createAssessmentAttempt({ studentId, assessment }) {
    return AssessmentResult.create({
        assessment: assessment._id,
        student: studentId,
        resultSlug: await createAssessmentResultSlug(assessment.slug),
        status: 'IN_PROGRESS',
    });
}

export async function ensureAssessmentResultSlug(result, assessment = result?.assessment) {
    if (result?.resultSlug) return result.resultSlug;
    const assessmentSlug = assessment?.slug;
    if (!result || !assessmentSlug) return null;

    result.resultSlug = await createAssessmentResultSlug(assessmentSlug);
    await result.save();
    return result.resultSlug;
}

export async function getCurrentAssessmentAccess() {
    const assessment = await ensureCurrentAssessment();
    const activeQuestions = await AssessmentQuestion.find({
        assessment: assessment._id,
        status: 'ACTIVE',
        category: { $in: REQUIRED_SECTIONS },
    }).select('category riasecDimension questionType options.score');

    const configuredSections = new Set(activeQuestions.map((question) => question.category));
    const hasRiasecTextQuestion = activeQuestions.some(
        (question) => question.category === 'RIASEC' && question.questionType === 'TEXT'
    );
    const configuredDimensions = new Set(
        hasRiasecTextQuestion
            ? RIASEC_DIMENSIONS
            : activeQuestions
                .filter((question) =>
                    question.category === 'RIASEC' &&
                    question.questionType !== 'TEXT' &&
                    question.options.some((option) => option.score > 0)
                )
                .map((question) => question.riasecDimension)
    );
    const missingSections = REQUIRED_SECTIONS.filter((section) => !configuredSections.has(section));
    const missingDimensions = RIASEC_DIMENSIONS.filter((dimension) => !configuredDimensions.has(dimension));
    const isConfigured = missingSections.length === 0 && missingDimensions.length === 0;
    const activeQuestionCount = activeQuestions.length;

    return {
        assessment,
        activeQuestionCount,
        isConfigured,
        missingSections,
        missingDimensions,
        isAvailable:
            assessment.publicationStatus === 'PUBLISHED' &&
            assessment.accessStatus === 'OPEN' &&
            isConfigured,
    };
}
