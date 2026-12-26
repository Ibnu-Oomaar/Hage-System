import AssessmentQuestion from '../../schema/assessmentQuestion.schema.js';
import mongoose from 'mongoose';
import { ensureCurrentAssessment } from '../../services/assessment.service.js';

const ALLOWED_CATEGORIES = ['RIASEC', 'ACADEMIC_STRENGTH', 'PERSONAL_VALUES', 'PREFERENCES'];
const RIASEC_DIMENSIONS = ['REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL'];

const closeAssessmentIfNoActiveQuestions = async (assessment) => {
    const activeQuestionCount = await AssessmentQuestion.countDocuments({
        assessment: assessment._id,
        status: 'ACTIVE',
    });

    if (activeQuestionCount === 0 && assessment.accessStatus === 'OPEN') {
        assessment.accessStatus = 'CLOSED';
        await assessment.save();
    }
};
// ==========================================
// 1. CREATE ASSESSMENT QUESTION
// ==========================================

export const createAssessmentQuestion = async (req, res) => {
    try {
        const {
            question,
            description,
            category,
            riasecDimension,
            questionType,
            options,
            isRequired,
            order,
        } = req.body;

        // VALIDATE REQUIRED FIELDS
        if (!question || !category || !questionType) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Question, category and question type are required.',
            });
        }

        // VALIDATE CATEGORY
        if (!ALLOWED_CATEGORIES.includes(category)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment question category.',
            });
        }

        if (category === 'RIASEC' && !RIASEC_DIMENSIONS.includes(riasecDimension)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Choose a RIASEC dimension for this question.',
            });
        }

        // VALIDATE QUESTION TYPE
        const allowedQuestionTypes = [
            'SINGLE_CHOICE',
            'MULTIPLE_CHOICE',
            'TEXT',
        ];

        if (!allowedQuestionTypes.includes(questionType)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment question type.',
            });
        }

        // VALIDATE OPTIONS
        if (
            ['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(questionType) &&
            (!Array.isArray(options) || options.length < 2)
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'At least two options are required for choice questions.',
            });
        }

        if (
            category === 'RIASEC' &&
            questionType !== 'TEXT' &&
            !options.some((option) => Number(option.score) > 0)
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'RIASEC questions require scored answer options.',
            });
        }

        const assessment = await ensureCurrentAssessment();

        // CREATE QUESTION
        const assessmentQuestion = await AssessmentQuestion.create({
            assessment: assessment._id,
            question,
            description,
            category,
            riasecDimension: category === 'RIASEC' ? riasecDimension : null,
            questionType,
            options: questionType === 'TEXT' ? [] : options,
            isRequired,
            order,
            createdBy: req.user.id,
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'Assessment question created successfully.',
            data: {
                assessmentQuestion,
            },
        });
    } catch (error) {
        console.error('Create Assessment Question Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};



 // ==========================================
// 2. GET ALL ASSESSMENT QUESTIONS
// ==========================================

export const getAllAssessmentQuestions = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            category,
            status,
        } = req.query;

        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        if (
            !Number.isInteger(pageNumber) ||
            !Number.isInteger(limitNumber) ||
            pageNumber < 1 ||
            limitNumber < 1 ||
            limitNumber > 100
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid pagination parameters.',
            });
        }

        const assessment = await ensureCurrentAssessment();
        const filter = { assessment: assessment._id };

        if (category) {
            filter.category = category;
        }

        if (status) {
            filter.status = status;
        }

        const skip = (pageNumber - 1) * limitNumber;

        const [assessmentQuestions, total] = await Promise.all([
            AssessmentQuestion.find(filter)
                .populate('createdBy', 'firstName lastName email')
                .sort({ order: 1, createdAt: -1 })
                .skip(skip)
                .limit(limitNumber),
            AssessmentQuestion.countDocuments(filter),
        ]);

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment questions retrieved successfully.',
            results: assessmentQuestions.length,
            pagination: {
                total,
                page: pageNumber,
                limit: limitNumber,
                totalPages: Math.ceil(total / limitNumber),
            },
            data: {
                assessmentQuestions,
            },
        });
    } catch (error) {
        console.error('Get All Assessment Questions Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};



 // ==========================================
// 3. GET ASSESSMENT QUESTION BY ID
// ==========================================

export const getAssessmentQuestionById = async (req, res) => {
    try {
        const { questionId } = req.params;

        // VALIDATE QUESTION ID
        if (!mongoose.Types.ObjectId.isValid(questionId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment question ID.',
            });
        }

        // FIND QUESTION
        const assessment = await ensureCurrentAssessment();
        const assessmentQuestion = await AssessmentQuestion.findOne({
            _id: questionId,
            assessment: assessment._id,
        })
            .populate('createdBy', 'firstName lastName email');

        if (!assessmentQuestion) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment question not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment question retrieved successfully.',
            data: {
                assessmentQuestion,
            },
        });
    } catch (error) {
        console.error('Get Assessment Question By ID Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};



 // ==========================================
// 4. UPDATE ASSESSMENT QUESTION
// ==========================================

export const updateAssessmentQuestion = async (req, res) => {
    try {
        const { questionId } = req.params;

        const {
            question,
            description,
            category,
            riasecDimension,
            questionType,
            options,
            isRequired,
            order,
        } = req.body;

        // VALIDATE QUESTION ID
        if (!mongoose.Types.ObjectId.isValid(questionId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment question ID.',
            });
        }

        // FIND QUESTION
        const assessment = await ensureCurrentAssessment();
        const assessmentQuestion = await AssessmentQuestion.findOne({
            _id: questionId,
            assessment: assessment._id,
        });

        if (!assessmentQuestion) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment question not found.',
            });
        }

        // VALIDATE CATEGORY
        if (category && !ALLOWED_CATEGORIES.includes(category)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment question category.',
            });
        }

        const finalCategory = category || assessmentQuestion.category;
        const finalDimension = category && category !== 'RIASEC'
            ? null
            : riasecDimension !== undefined
                ? riasecDimension
                : assessmentQuestion.riasecDimension;

        if (finalCategory === 'RIASEC' && !RIASEC_DIMENSIONS.includes(finalDimension)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Choose a RIASEC dimension for this question.',
            });
        }

        // VALIDATE QUESTION TYPE
        const allowedQuestionTypes = [
            'SINGLE_CHOICE',
            'MULTIPLE_CHOICE',
            'TEXT',
        ];

        if (questionType && !allowedQuestionTypes.includes(questionType)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment question type.',
            });
        }

        const finalQuestionType = questionType || assessmentQuestion.questionType;
        const finalOptions = options !== undefined
            ? options
            : assessmentQuestion.options;
        if (
            ['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(finalQuestionType) &&
            (!Array.isArray(finalOptions) || finalOptions.length < 2)
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'At least two options are required for choice questions.',
            });
        }

        if (
            finalCategory === 'RIASEC' &&
            finalQuestionType !== 'TEXT' &&
            !finalOptions.some((option) => Number(option.score) > 0)
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'RIASEC questions require scored answer options.',
            });
        }

        if (question !== undefined) assessmentQuestion.question = question;
        if (description !== undefined) assessmentQuestion.description = description;
        if (category !== undefined) assessmentQuestion.category = category;
        if (category !== undefined || riasecDimension !== undefined) {
            assessmentQuestion.riasecDimension = finalCategory === 'RIASEC' ? finalDimension : null;
        }
        if (questionType !== undefined) assessmentQuestion.questionType = questionType;

        if (finalQuestionType === 'TEXT') {
            assessmentQuestion.options = [];
        } else if (options !== undefined) {
            assessmentQuestion.options = options;
        }

        if (isRequired !== undefined) assessmentQuestion.isRequired = isRequired;
        if (order !== undefined) assessmentQuestion.order = order;

        await assessmentQuestion.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment question updated successfully.',
            data: {
                assessmentQuestion,
            },
        });
    } catch (error) {
        console.error('Update Assessment Question Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};



// ==========================================
// 5. DEACTIVATE ASSESSMENT QUESTION
// ==========================================

export const deactivateAssessmentQuestion = async (req, res) => {
    try {
        const { questionId } = req.params;

        // VALIDATE QUESTION ID
        if (!mongoose.Types.ObjectId.isValid(questionId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment question ID.',
            });
        }

        // FIND QUESTION
        const assessment = await ensureCurrentAssessment();
        const assessmentQuestion = await AssessmentQuestion.findOne({
            _id: questionId,
            assessment: assessment._id,
        });

        if (!assessmentQuestion) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment question not found.',
            });
        }

        // CHECK CURRENT STATUS
        if (assessmentQuestion.status === 'INACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Assessment question is already inactive.',
            });
        }

        // DEACTIVATE QUESTION
        assessmentQuestion.status = 'INACTIVE';

        await assessmentQuestion.save();
        await closeAssessmentIfNoActiveQuestions(assessment);

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment question deactivated successfully.',
            data: {
                assessmentQuestion,
            },
        });
    } catch (error) {
        console.error('Deactivate Assessment Question Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};


// ==========================================
// 6. ACTIVATE ASSESSMENT QUESTION
// ==========================================

export const activateAssessmentQuestion = async (req, res) => {
    try {
        const { questionId } = req.params;

        // VALIDATE QUESTION ID
        if (!mongoose.Types.ObjectId.isValid(questionId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment question ID.',
            });
        }

        // FIND QUESTION
        const assessment = await ensureCurrentAssessment();
        const assessmentQuestion = await AssessmentQuestion.findOne({
            _id: questionId,
            assessment: assessment._id,
        });

        if (!assessmentQuestion) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment question not found.',
            });
        }

        // CHECK CURRENT STATUS
        if (assessmentQuestion.status === 'ACTIVE') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Assessment question is already active.',
            });
        }

        // ACTIVATE QUESTION
        assessmentQuestion.status = 'ACTIVE';

        await assessmentQuestion.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment question activated successfully.',
            data: {
                assessmentQuestion,
            },
        });
    } catch (error) {
        console.error('Activate Assessment Question Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};



// ==========================================
// 7. DELETE ASSESSMENT QUESTION (SOFT DELETE)
// ==========================================

export const deleteAssessmentQuestion = async (req, res) => {
    try {
        const { questionId } = req.params;

        // VALIDATE QUESTION ID
        if (!mongoose.Types.ObjectId.isValid(questionId)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment question ID.',
            });
        }

        // FIND QUESTION
        const assessment = await ensureCurrentAssessment();
        const assessmentQuestion = await AssessmentQuestion.findOne({
            _id: questionId,
            assessment: assessment._id,
        });

        if (!assessmentQuestion) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Assessment question not found.',
            });
        }

        // SOFT DELETE
        assessmentQuestion.status = 'INACTIVE';

        await assessmentQuestion.save();
        await closeAssessmentIfNoActiveQuestions(assessment);

        return res.status(200).json({
            isSuccess: true,
            message: 'Assessment question deleted successfully.',
            data: {
                assessmentQuestion,
            },
        });
    } catch (error) {
        console.error('Delete Assessment Question Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Internal server error.',
        });
    }
};
