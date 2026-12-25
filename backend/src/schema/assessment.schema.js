import mongoose from 'mongoose';

const assessmentSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            required: true,
            unique: true,
            immutable: true,
            default: 'student-assessment',
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150,
            default: 'Student assessment',
        },

        publicationStatus: {
            type: String,
            enum: ['DRAFT', 'PUBLISHED'],
            default: 'DRAFT',
        },

        accessStatus: {
            type: String,
            enum: ['CLOSED', 'OPEN'],
            default: 'CLOSED',
        },
    },
    {
        timestamps: true,
    }
);

const Assessment = mongoose.model('Assessment', assessmentSchema);

export default Assessment;
