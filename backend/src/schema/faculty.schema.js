import mongoose from 'mongoose';

const facultySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Faculty name is required.'],
            trim: true,
            maxlength: 150,
        },

        slug: {
            type: String,
            required: [true, 'Faculty slug is required.'],
            trim: true,
            lowercase: true,
            maxlength: 150,
        },

        description: {
            type: String,
            required: [true, 'Faculty description is required.'],
            trim: true,
            maxlength: 2000,
        },

        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department',
            required: [true, 'Department is required.'],
            index: true,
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

// Prevent duplicate faculty names inside one department
facultySchema.index(
    { department: 1, name: 1 },
    { unique: true }
);

// Prevent duplicate faculty slugs inside one department
facultySchema.index(
    { department: 1, slug: 1 },
    { unique: true }
);

const Faculty = mongoose.model('Faculty', facultySchema);

export default Faculty;

