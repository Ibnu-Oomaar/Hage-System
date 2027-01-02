import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Department name is required.'],
            trim: true,
            maxlength: [150, 'Department name cannot exceed 150 characters.'],
        },

        slug: {
            type: String,
            required: [true, 'Department slug is required.'],
            trim: true,
            lowercase: true,
        },

        description: {
            type: String,
            required: [true, 'Department description is required.'],
            trim: true,
            maxlength: [2000, 'Department description cannot exceed 2000 characters.'],
        },

        university: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'University',
            required: [true, 'University reference is required.'],
        },

        image: {
            type: String,
            default: null,
            trim: true,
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

// Prevent duplicate department names within the same university.
departmentSchema.index(
    { university: 1, name: 1 },
    { unique: true }
);

departmentSchema.index(
    { university: 1, name: 1 },
    {
        unique: true,
        collation: { locale: 'en', strength: 2 },
        name: 'unique_department_name_per_university_case_insensitive',
    }
);

// Prevent duplicate slugs within the same university.
departmentSchema.index(
    { university: 1, slug: 1 },
    { unique: true }
);

const Department = mongoose.model('Department', departmentSchema);

export default Department;
