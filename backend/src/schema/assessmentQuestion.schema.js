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
                'RIASEC',
                'ACADEMIC_STRENGTH',
                'PERSONAL_VALUES',
                'PREFERENCES',
            ],
        },

        riasecDimension: {
            type: String,
            enum: ['REALISTIC', 'INVESTIGATIVE', 'ARTISTIC', 'SOCIAL', 'ENTERPRISING', 'CONVENTIONAL', null],
            default: null,
            validate: {
                validator(value) {
                    return this.category === 'RIASEC' ? Boolean(value) : value == null;
                },
                message: 'A RIASEC question must have exactly one RIASEC dimension.',
            },
        },

        questionType: {
            type: String,
            enum: ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TEXT'],
            default: 'SINGLE_CHOICE',
            validate: {
                validator(value) {
                    return this.category !== 'RIASEC' || value !== 'TEXT';
                },
                message: 'RIASEC questions must use scored answer options.',
            },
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
                    min: 0,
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
