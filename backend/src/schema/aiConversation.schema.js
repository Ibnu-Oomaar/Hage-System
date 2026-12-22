
import mongoose from 'mongoose';

const aiMessageSchema = new mongoose.Schema(
    {
        role: {
            type: String,
            enum: ['user', 'assistant'],
            required: true,
        },

        content: {
            type: String,
            required: true,
            trim: true,
        },
    },
    {
        timestamps: true,
        _id: true,
    }
);

const aiConversationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },

        title: {
            type: String,
            trim: true,
            default: 'New Conversation',
        },

        messages: {
            type: [aiMessageSchema],
            default: [],
        },

        lastMessageAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

aiConversationSchema.index({
    user: 1,
    lastMessageAt: -1,
});

const AIConversation = mongoose.model(
    'AIConversation',
    aiConversationSchema
);

export default AIConversation;
