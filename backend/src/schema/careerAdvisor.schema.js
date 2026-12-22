
import mongoose from 'mongoose';

const careerAdvisorSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: [true, 'Career advisor name is required.'],
            trim: true,
            maxlength: 150,
        },

        email: {
            type: String,
            required: [true, 'Email address is required.'],
            trim: true,
            lowercase: true,
        },

        phone: {
            type: String,
            trim: true,
            default: null,
        },

        profileImage: {
            type: String,
            trim: true,
            default: null,
        },

        specialization: {
            type: [String],
            required: [true, 'At least one specialization is required.'],
            validate: {
                validator: (value) => value.length > 0,
                message: 'At least one specialization is required.',
            },
        },

        qualifications: {
            type: [String],
            default: [],
        },

        experienceYears: {
            type: Number,
            min: 0,
            default: 0,
        },

        bio: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: null,
        },

        languages: {
            type: [String],
            default: ['English'],
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        status: {
            type: String,
            enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED'],
            default: 'ACTIVE',
        },
    },
    {
        timestamps: true,
    }
);

careerAdvisorSchema.index(
    { email: 1 },
    { unique: true }
);

careerAdvisorSchema.index({ status: 1 });

careerAdvisorSchema.index({ specialization: 1 });

const CareerAdvisor = mongoose.model(
    'CareerAdvisor',
    careerAdvisorSchema
);

export default CareerAdvisor;
