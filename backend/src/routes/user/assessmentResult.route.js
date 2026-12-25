import express from 'express';

import {
    completeAssessment,
    createAssessmentResult,
    deleteAssessmentResult,
    getAssessmentAvailability,
    getAllAssessmentResults,
    getAssessmentQuestions,
    getAssessmentResultById,
    submitAssessmentAnswers,
} from '../../controllers/user/assessmentResult.controller.js';

import userAuthMiddleware from '../../middlewares/user/user_Auth.middleware.js';

const router = express.Router();

// USER AUTHENTICATION
router.use(userAuthMiddleware);

// ASSESSMENT RESULT ROUTES
router.get('/availability', getAssessmentAvailability);

router.get('/questions', getAssessmentQuestions);

router.post('/', createAssessmentResult);

router.patch('/:assessmentId/answers', submitAssessmentAnswers);

router.patch('/:assessmentId/complete', completeAssessment);

router.get('/', getAllAssessmentResults);

router.get('/:assessmentId', getAssessmentResultById);

router.delete('/:assessmentId', deleteAssessmentResult);

export default router;
