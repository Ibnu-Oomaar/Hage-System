
import AssessmentQuestion from '../../schema/assessmentQuestion.schema.js';

// ==========================================
// 1. CREATE ASSESSMENT QUESTION
// ==========================================

export const createAssessmentQuestion = async (req, res) => {
    try {
        const {
            question,
            description,
            category,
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
        const allowedCategories = [
            'INTEREST',
            'SKILLS',
            'ACADEMIC_STRENGTH',
            'PERSONALITY',
            'CAREER_PREFERENCE',
        ];

        if (!allowedCategories.includes(category)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Invalid assessment question category.',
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

        // CREATE QUESTION
        const assessmentQuestion = await AssessmentQuestion.create({
            question,
            description,
            category,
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
