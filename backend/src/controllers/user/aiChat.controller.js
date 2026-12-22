
import AIConversation from '../../schema/aiConversation.schema.js';

// ==========================================
// 1. CREATE CONVERSATION
// ==========================================

export const createConversation = async (req, res) => {
    try {
        const userId = req.user.id;

        const conversation = await AIConversation.create({
            user: userId,
            title: 'New Conversation',
            messages: [],
        });

        return res.status(201).json({
            isSuccess: true,
            message: 'AI conversation created successfully.',
            data: conversation,
        });

    } catch (error) {
        console.error('Create AI Conversation Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to create AI conversation.',
        });
    }
};



import AIConversation from '../../schema/aiConversation.schema.js';
import genAI from '../../config/gemini.config.js';

// ==========================================
// 2. SEND MESSAGE
// ==========================================

export const sendMessage = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;
        const { message } = req.body || {};

        // 1. VALIDATE MESSAGE
        if (!message || typeof message !== 'string' || !message.trim()) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Message is required.',
            });
        }

        // 2. FIND USER CONVERSATION
        const conversation = await AIConversation.findOne({
            _id: conversationId,
            user: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        // 3. SAVE USER MESSAGE
        conversation.messages.push({
            role: 'user',
            content: message.trim(),
        });

        // 4. PREPARE CONVERSATION HISTORY
        const contents = conversation.messages.map((item) => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: item.content }],
        }));

        // 5. GENERATE AI RESPONSE
        const response = await genAI.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents,
        });

        const aiMessage = response.text;

        if (!aiMessage) {
            throw new Error('Gemini returned an empty response.');
        }

        // 6. SAVE AI RESPONSE
        conversation.messages.push({
            role: 'assistant',
            content: aiMessage,
        });

        // 7. UPDATE LAST MESSAGE TIME
        conversation.lastMessageAt = new Date();

        // 8. SAVE CONVERSATION
        await conversation.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'AI response generated successfully.',
            data: {
                conversationId: conversation._id,
                userMessage: message.trim(),
                aiMessage,
                lastMessageAt: conversation.lastMessageAt,
            },
        });

    } catch (error) {
        console.error('Send AI Message Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to generate AI response.',
        });
    }
};



// ==========================================
// 3. GET ALL CONVERSATIONS
// ==========================================

export const getAllConversations = async (req, res) => {
    try {
        const userId = req.user.id;

        // 1. GET USER CONVERSATIONS
        const conversations = await AIConversation.find({
            user: userId,
        })
            .select('title lastMessageAt createdAt updatedAt')
            .sort({ lastMessageAt: -1 });

        return res.status(200).json({
            isSuccess: true,
            message: 'Conversations retrieved successfully.',
            results: conversations.length,
            data: conversations,
        });

    } catch (error) {
        console.error('Get All AI Conversations Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve conversations.',
        });
    }
};



// ==========================================
// 4. GET CONVERSATION BY ID
// ==========================================

export const getConversationById = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;

        // 1. FIND USER CONVERSATION
        const conversation = await AIConversation.findOne({
            _id: conversationId,
            user: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Conversation retrieved successfully.',
            data: conversation,
        });

    } catch (error) {
        console.error('Get AI Conversation By ID Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to retrieve conversation.',
        });
    }
};



 // ==========================================
// 5. DELETE CONVERSATION
// ==========================================

export const deleteConversation = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;

        // 1. FIND AND DELETE USER CONVERSATION
        const conversation = await AIConversation.findOneAndDelete({
            _id: conversationId,
            user: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Conversation deleted successfully.',
        });

    } catch (error) {
        console.error('Delete AI Conversation Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to delete conversation.',
        });
    }
};



 // ==========================================
// 6. RENAME CONVERSATION
// ==========================================

export const renameConversation = async (req, res) => {
    try {
        const userId = req.user.id;
        const { conversationId } = req.params;
        const { title } = req.body || {};

        // 1. VALIDATE TITLE
        if (!title || typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Conversation title is required.',
            });
        }

        // 2. FIND USER CONVERSATION
        const conversation = await AIConversation.findOne({
            _id: conversationId,
            user: userId,
        });

        if (!conversation) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Conversation not found.',
            });
        }

        // 3. UPDATE TITLE
        conversation.title = title.trim();

        await conversation.save();

        return res.status(200).json({
            isSuccess: true,
            message: 'Conversation renamed successfully.',
            data: conversation,
        });

    } catch (error) {
        console.error('Rename AI Conversation Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Failed to rename conversation.',
        });
    }
};
