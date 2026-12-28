import mongoose from 'mongoose';

const universitySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'University name is required.'],
            trim: true,
            unique: true,
            maxlength: [150, 'University name cannot exceed 150 characters.'],
        },

        slug: {
            type: String,
            required: [true, 'University slug is required.'],
            trim: true,
            lowercase: true,
            unique: true,
        },

        logo: {
            type: String,
            default: null,
            trim: true,
        },

        coverImage: {
            type: String,
            default: null,
            trim: true,
        },

        description: {
            type: String,
            required: [true, 'University description is required.'],
            trim: true,
            maxlength: [2000, 'Description cannot exceed 2000 characters.'],
        },

        location: {
            city: {
                type: String,
                required: [true, 'University city is required.'],
                trim: true,
            },
            country: {
                type: String,
                default: 'Somaliland',
                trim: true,
            },
            address: {
                type: String,
                default: null,
                trim: true,
            },
        },

        website: {
            type: String,
            default: null,
            trim: true,
        },

        email: {
            type: String,
            default: null,
            lowercase: true,
            trim: true,
        },

        phone: {
            type: String,
            default: null,
            trim: true,
        },

        establishedYear: {
            type: Number,
            min: 1800,
            max: new Date().getFullYear(),
            default: null,
        },

        ranking: {
            somaliland: {
                type: Number,
                min: 1,
                default: null,
            },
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

const University = mongoose.model('University', universitySchema);

export default University;
