import AssessmentQuestion from '../../schema/assessmentQuestion.schema.js';
import {
    ensureCurrentAssessment,
    getCurrentAssessmentAccess,
} from '../../services/assessment.service.js';

const settingsFor = async (assessment) => {
    const access = await getCurrentAssessmentAccess();

    return {
        assessment,
        activeQuestionCount: access.activeQuestionCount,
        isConfigured: access.isConfigured,
        missingSections: access.missingSections,
        missingDimensions: access.missingDimensions,
    };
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
        const { title, publicationStatus, accessStatus } = req.body;
        const allowedPublicationStatuses = ['DRAFT', 'PUBLISHED'];
        const allowedAccessStatuses = ['CLOSED', 'OPEN'];

        if (
            title === undefined &&
            publicationStatus === undefined &&
            accessStatus === undefined
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Provide an assessment name, publication status, or access status to update.',
            });
        }

        if (title !== undefined && (typeof title !== 'string' || !title.trim() || title.trim().length > 150)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Assessment name must contain between 1 and 150 characters.',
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

        const access = await getCurrentAssessmentAccess();
        const isPublishing =
            publicationStatus === 'PUBLISHED' && assessment.publicationStatus !== 'PUBLISHED';
        const isOpening =
            accessStatus === 'OPEN' && assessment.accessStatus !== 'OPEN';

        if (
            (isPublishing || isOpening) &&
            !access.isConfigured
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Configure every required assessment section before publishing or opening student access.',
                data: {
                    missingSections: access.missingSections,
                    missingDimensions: access.missingDimensions,
                },
            });
        }

        if (publicationStatus !== undefined && nextPublicationStatus === 'DRAFT' && accessStatus === undefined) {
            nextAccessStatus = 'CLOSED';
        }

        if (
            (publicationStatus !== undefined || accessStatus !== undefined) &&
            nextPublicationStatus === 'PUBLISHED' &&
            activeQuestionCount === 0
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Add and activate at least one question before publishing the assessment.',
            });
        }

        if (
            (publicationStatus !== undefined || accessStatus !== undefined) &&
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
        if (title !== undefined) assessment.title = title.trim();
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
