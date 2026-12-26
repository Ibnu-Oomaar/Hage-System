import mongoose from 'mongoose';

const aiRecommendationSchema = new mongoose.Schema(
    {
        student: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Student is required.'],
            index: true,
        },

        assessmentResult: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'AssessmentResult',
            default: null,
        },

        recommendedFaculties: [
            {
                faculty: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Faculty',
                    required: true,
                },

                matchPercentage: {
                    type: Number,
                    min: 0,
                    max: 100,
                    default: null,
                },

                reason: {
                    type: String,
                    trim: true,
                    required: true,
                    maxlength: 2000,
                },

                offeringFaculties: [
                    {
                        type: mongoose.Schema.Types.ObjectId,
                        ref: 'Faculty',
                    },
                ],
            },
        ],

        selectedFaculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Faculty',
            default: null,
        },

        selectedUniversity: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'University',
            default: null,
        },

        aiExplanation: {
            type: String,
            trim: true,
            required: [true, 'AI explanation is required.'],
            maxlength: 5000,
        },

        basedOn: {
            interests: {
                type: [String],
                default: [],
            },

            skills: {
                type: [String],
                default: [],
            },

            academicStrengths: {
                type: [String],
                default: [],
            },

            careerPreferences: {
                type: [String],
                default: [],
            },

            personalValues: {
                type: [String],
                default: [],
            },

            preferences: {
                type: [String],
                default: [],
            },

            riasecScores: {
                REALISTIC: { type: Number, default: 0 },
                INVESTIGATIVE: { type: Number, default: 0 },
                ARTISTIC: { type: Number, default: 0 },
                SOCIAL: { type: Number, default: 0 },
                ENTERPRISING: { type: Number, default: 0 },
                CONVENTIONAL: { type: Number, default: 0 },
            },
        },

        model: {
            type: String,
            trim: true,
            default: null,
        },

        status: {
            type: String,
            enum: ['GENERATED', 'VIEWED', 'ACCEPTED', 'REJECTED'],
            default: 'GENERATED',
        },
    },
    {
        timestamps: true,
    }
);

aiRecommendationSchema.index({ student: 1, createdAt: -1 });

const AIRecommendation = mongoose.model(
    'AIRecommendation',
    aiRecommendationSchema
);

export default AIRecommendation;
