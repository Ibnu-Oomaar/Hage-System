import AssessmentQuestion from '../../schema/assessmentQuestion.schema.js';
import { ensureCurrentAssessment } from '../../services/assessment.service.js';

const settingsFor = async (assessment) => {
    const activeQuestionCount = await AssessmentQuestion.countDocuments({
        assessment: assessment._id,
        status: 'ACTIVE',
    });

    return { assessment, activeQuestionCount };
};

export const getCurrentAssessmentSettings = async (req, res) => {
    try {
        const assessment = await ensureCurrentAssessment();
        const settings = await settingsFor(assessment);

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment settings retrieved successfully.',
            data: settings,
        });
    } catch (error) {
        console.error('Get Assessment Settings Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};

export const updateCurrentAssessmentSettings = async (req, res) => {
    try {
        const { publicationStatus, accessStatus } = req.body;
        const allowedPublicationStatuses = ['DRAFT', 'PUBLISHED'];
        const allowedAccessStatuses = ['CLOSED', 'OPEN'];

        if (
            publicationStatus === undefined &&
            accessStatus === undefined
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Provide a publication or access status to update.',
            });
        }

        if (
            publicationStatus !== undefined &&
            !allowedPublicationStatuses.includes(publicationStatus)
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment publication status.',
            });
        }

        if (
            accessStatus !== undefined &&
            !allowedAccessStatuses.includes(accessStatus)
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment access status.',
            });
        }

        const assessment = await ensureCurrentAssessment();
        const activeQuestionCount = await AssessmentQuestion.countDocuments({
            assessment: assessment._id,
            status: 'ACTIVE',
        });

        const nextPublicationStatus = publicationStatus ?? assessment.publicationStatus;
        let nextAccessStatus = accessStatus ?? assessment.accessStatus;

        if (nextPublicationStatus === 'DRAFT' && accessStatus === undefined) {
            nextAccessStatus = 'CLOSED';
        }

        if (
            nextPublicationStatus === 'PUBLISHED' &&
            activeQuestionCount === 0
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Add and activate at least one question before publishing the assessment.',
            });
        }

        if (
            nextAccessStatus === 'OPEN' &&
            (nextPublicationStatus !== 'PUBLISHED' || activeQuestionCount === 0)
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Publish the assessment with at least one active question before opening it to students.',
            });
        }

        assessment.publicationStatus = nextPublicationStatus;
        assessment.accessStatus = nextAccessStatus;
        await assessment.save();

        const settings = await settingsFor(assessment);

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment settings updated successfully.',
            data: settings,
        });
    } catch (error) {
        console.error('Update Assessment Settings Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};
