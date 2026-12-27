import mongoose from 'mongoose';

const assessmentResultSchema = new mongoose.Schema(
    {
        assessment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Assessment',
            default: null,
            index: true,
        },

        // Public attempt identifier used with the assessment slug in browser URLs.
        // Database relationships continue to use the AssessmentResult _id.
        resultSlug: {
            type: String,
            trim: true,
            lowercase: true,
            unique: true,
            sparse: true,
        },

        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Student is required.'],
            index: true,
        },

        answers: [
            {
                question: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'AssessmentQuestion',
                    required: true,
                },

                selectedOptions: {
                    type: [String],
                    default: [],
                },

                textAnswer: {
                    type: String,
                    trim: true,
                    default: null,
                },
            },
        ],

        categoryScores: {
            INTEREST: {
                type: Number,
                default: 0,
                min: 0,
            },
            SKILLS: {
                type: Number,
                default: 0,
                min: 0,
            },
            ACADEMIC_STRENGTH: {
                type: Number,
                default: 0,
                min: 0,
            },
            PERSONALITY: {
                type: Number,
                default: 0,
                min: 0,
            },
            CAREER_PREFERENCE: {
                type: Number,
                default: 0,
                min: 0,
            },
        },

        riasecScores: {
            REALISTIC: { type: Number, default: 0, min: 0 },
            INVESTIGATIVE: { type: Number, default: 0, min: 0 },
            ARTISTIC: { type: Number, default: 0, min: 0 },
            SOCIAL: { type: Number, default: 0, min: 0 },
            ENTERPRISING: { type: Number, default: 0, min: 0 },
            CONVENTIONAL: { type: Number, default: 0, min: 0 },
        },

        sectionScores: {
            RIASEC: { type: Number, default: 0, min: 0 },
            ACADEMIC_STRENGTH: { type: Number, default: 0, min: 0 },
            PERSONAL_VALUES: { type: Number, default: 0, min: 0 },
            PREFERENCES: { type: Number, default: 0, min: 0 },
        },

        assessmentVersion: {
            type: String,
            enum: ['CURRENT', null],
            default: null,
        },

        totalScore: {
            type: Number,
            default: 0,
            min: 0,
        },

        aiAnalysis: {
            type: String,
            trim: true,
            default: null,
            maxlength: 5000,
        },

        recommendation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'AIRecommendation',
            default: null,
        },

        status: {
            type: String,
            enum: ['IN_PROGRESS', 'COMPLETED'],
            default: 'IN_PROGRESS',
        },

        completedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

assessmentResultSchema.index({ student: 1, createdAt: -1 });

const AssessmentResult = mongoose.model(
    'AssessmentResult',
    assessmentResultSchema
);

export default AssessmentResult;
