import express from 'express';

import {
    generateAIRecommendation,
    getAIRecommendationById,
    getAllAIRecommendations,
    selectRecommendationUniversity,
    updateAIRecommendationStatus,
} from '../../controllers/user/aiRecommendation.controller.js';

import userAuthMiddleware from '../../middlewares/user/user_Auth.middleware.js';

const router = express.Router();

// USER AUTHENTICATION
router.use(userAuthMiddleware);

// AI RECOMMENDATION ROUTES
router.get('/', getAllAIRecommendations);

router.post('/from-assessment/:assessmentResultId', generateAIRecommendation);

router.patch('/:recommendationId/selection', selectRecommendationUniversity);

router.get('/:recommendationId', getAIRecommendationById);

router.patch('/:recommendationId/status', updateAIRecommendationStatus);

export default router;
