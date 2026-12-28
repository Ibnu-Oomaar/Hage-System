import mongoose from 'mongoose';

const careerPathSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Career path title is required.'],
            trim: true,
            maxlength: 150,
        },

        slug: {
            type: String,
            required: [true, 'Career path slug is required.'],
            trim: true,
            lowercase: true,
            maxlength: 150,
        },

        description: {
            type: String,
            required: [true, 'Career path description is required.'],
            trim: true,
            maxlength: 2000,
        },

        faculty: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Faculty',
            required: [true, 'Faculty is required.'],
            index: true,
        },

        requiredSkills: {
            type: [String],
            default: [],
        },

        responsibilities: {
            type: [String],
            default: [],
        },

        workSettings: {
            type: [String],
            default: [],
        },

        status: {
            type: String,
            enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'DELETED'],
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

careerPathSchema.index(
    { faculty: 1, title: 1 },
    { unique: true }
);

careerPathSchema.index(
    { faculty: 1, slug: 1 },
    { unique: true }
);

const CareerPath = mongoose.model('CareerPath', careerPathSchema);

export default CareerPath;
