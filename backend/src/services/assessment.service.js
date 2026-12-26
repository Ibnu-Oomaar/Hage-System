import Assessment from '../schema/assessment.schema.js';
import AssessmentQuestion from '../schema/assessmentQuestion.schema.js';
import AssessmentResult from '../schema/assessmentResult.schema.js';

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
