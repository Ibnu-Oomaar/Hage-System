
import { Router } from 'express';

import {
    createConversation,
    sendMessage,
    getAllConversations,
    getConversationById,
    deleteConversation,
    renameConversation,
    clearConversation,
    regenerateResponse,
    getConversationHistory,
    analyzeStudent,
    recommendFaculties,
    compareDepartments,
    compareUniversities,
    compareFaculties,
} from '../../controllers/user/aiChat.controller.js';

import userAuthMiddleware from '../../middlewares/user/user_Auth.middleware.js';

const router = Router();

// ==========================================
// PROTECT ALL AI CHAT ROUTES
// ==========================================

router.use(userAuthMiddleware);

// ==========================================
// AI CONVERSATION MANAGEMENT
// ==========================================

router.post('/conversations', createConversation);

router.get('/conversations', getAllConversations);

router.get('/conversations/:conversationId', getConversationById);

router.delete('/conversations/:conversationId', deleteConversation);

router.patch('/conversations/:conversationId/rename', renameConversation);

router.delete('/conversations/:conversationId/clear', clearConversation);

// ==========================================
// AI CHAT
// ==========================================

router.post('/conversations/:conversationId/messages', sendMessage);

router.post('/conversations/:conversationId/regenerate', regenerateResponse);

router.get('/conversations/:conversationId/history', getConversationHistory);

// ==========================================
// STUDENT INTELLIGENCE
// ==========================================

router.post('/analyze-student', analyzeStudent);

router.post('/recommend-faculties', recommendFaculties);

// ==========================================
// COMPARISON
// ==========================================

router.post('/compare-departments', compareDepartments);

router.post('/compare-universities', compareUniversities);

router.post('/compare-faculties', compareFaculties);

export default router;
