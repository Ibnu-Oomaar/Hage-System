import mongoose from 'mongoose';
import { uniqueSlugFor } from '../utils/slug.js';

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

        slug: {
            type: String,
            required: true,
            unique: true,
            sparse: true,
            trim: true,
            lowercase: true,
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

assessmentSchema.pre('validate', async function generateAssessmentSlug() {
    if (this.isNew || this.isModified('title') || !this.slug) {
        this.slug = await uniqueSlugFor(this.constructor, this.title, this._id);
    }
});

const Assessment = mongoose.model('Assessment', assessmentSchema);

export default Assessment;
