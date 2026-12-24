
import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Report title is required.'],
            trim: true,
            maxlength: [160, 'Report title cannot exceed 160 characters.'],
        },

        description: {
            type: String,
            trim: true,
            maxlength: [1000, 'Report description cannot exceed 1000 characters.'],
            default: '',
        },

        reportType: {
            type: String,
            enum: ['FULL_SYSTEM', 'MODULE', 'CUSTOM'],
            required: true,
        },

        generatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        includedModules: {
            type: [String],
            default: [],
        },

        appliedFilters: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },

        fileName: {
            type: String,
            trim: true,
            default: null,
        },

        fileFormat: {
            type: String,
            enum: ['XLSX'],
            default: 'XLSX',
        },

        mimeType: {
            type: String,
            default: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        },

        fileSize: {
            type: Number,
            min: 0,
            default: 0,
        },

        storageProvider: {
            type: String,
            enum: ['MONGODB_GRIDFS'],
            default: 'MONGODB_GRIDFS',
        },

        storageFileId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null,
        },

        recordCount: {
            type: Number,
            min: 0,
            default: 0,
        },

        moduleRecordCounts: [
            {
                moduleName: {
                    type: String,
                    required: true,
                },
                recordCount: {
                    type: Number,
                    min: 0,
                    default: 0,
                },
                _id: false,
            },
        ],

        generationStatus: {
            type: String,
            enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'],
            default: 'PENDING',
        },

        errorMessage: {
            type: String,
            default: null,
            maxlength: 2000,
        },

        generatedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

reportSchema.index({ generatedBy: 1, createdAt: -1 });
reportSchema.index({ reportType: 1, createdAt: -1 });
reportSchema.index({ generationStatus: 1, createdAt: -1 });

const Report = mongoose.model('Report', reportSchema);

export default Report;
