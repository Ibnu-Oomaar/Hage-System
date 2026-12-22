
import express from 'express';

import {
    generateAIRecommendations,
    getAllAIRecommendations,
    getAIRecommendationById,
    updateAIRecommendationStatus,
    deleteAIRecommendation,
} from '../../controllers/user/aiRecommendation.controller.js';

import userAuthMiddleware from '../../middlewares/user/user_Auth.middleware.js';

const router = express.Router();

// USER AUTHENTICATION
router.use(userAuthMiddleware);

// AI RECOMMENDATION ROUTES
router.post('/generate', generateAIRecommendations);

router.get('/', getAllAIRecommendations);

router.get('/:recommendationId', getAIRecommendationById);

router.patch('/:recommendationId/status', updateAIRecommendationStatus);

router.delete('/:recommendationId', deleteAIRecommendation);

export default router;
