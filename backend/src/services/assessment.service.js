import Assessment from '../schema/assessment.schema.js';
import AssessmentQuestion from '../schema/assessmentQuestion.schema.js';
import AssessmentResult from '../schema/assessmentResult.schema.js';

const CURRENT_ASSESSMENT_KEY = 'student-assessment';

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

export async function getCurrentAssessmentAccess() {
    const assessment = await ensureCurrentAssessment();
    const activeQuestionCount = await AssessmentQuestion.countDocuments({
        assessment: assessment._id,
        status: 'ACTIVE',
    });

    return {
        assessment,
        activeQuestionCount,
        isAvailable:
            assessment.publicationStatus === 'PUBLISHED' &&
            assessment.accessStatus === 'OPEN' &&
            activeQuestionCount > 0,
    };
}
