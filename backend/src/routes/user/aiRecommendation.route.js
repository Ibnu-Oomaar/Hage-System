import express from 'express';

import {
    deleteAIRecommendation,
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

router.patch('/:recommendationId/selection', selectRecommendationUniversity);

router.get('/:recommendationId', getAIRecommendationById);

router.patch('/:recommendationId/status', updateAIRecommendationStatus);

router.delete('/:recommendationId', deleteAIRecommendation);

export default router;
