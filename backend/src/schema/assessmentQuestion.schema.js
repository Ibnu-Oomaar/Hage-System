import mongoose from 'mongoose';

const assessmentQuestionSchema = new mongoose.Schema(
    {
        assessment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Assessment',
            required: true,
        },

        question: {
            type: String,
            required: [true, 'Question is required.'],
            trim: true,
            maxlength: 1000,
        },

        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: null,
        },

        category: {
            type: String,
            required: [true, 'Question category is required.'],
            enum: [
                'INTEREST',
                'SKILLS',
                'ACADEMIC_STRENGTH',
                'PERSONALITY',
                'CAREER_PREFERENCE',
            ],
        },

        questionType: {
            type: String,
            enum: ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TEXT'],
            default: 'SINGLE_CHOICE',
        },

        options: [
            {
                label: {
                    type: String,
                    required: true,
                    trim: true,
                },
                value: {
                    type: String,
                    required: true,
                    trim: true,
                },
                score: {
                    type: Number,
                    default: 0,
                },
            },
        ],

        isRequired: {
            type: Boolean,
            default: true,
        },

        order: {
            type: Number,
            required: true,
            min: 1,
        },

        status: {
            type: String,
            enum: ['ACTIVE', 'INACTIVE'],
            default: 'ACTIVE',
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

assessmentQuestionSchema.index({ category: 1, status: 1 });
assessmentQuestionSchema.index({ assessment: 1, status: 1, order: 1 });
assessmentQuestionSchema.index({ question: 1 }, { unique: true });

const AssessmentQuestion = mongoose.model(
    'AssessmentQuestion',
    assessmentQuestionSchema
);

export default AssessmentQuestion;
