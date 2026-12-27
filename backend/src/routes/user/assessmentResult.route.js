import express from 'express';

import {
    completeAssessment,
    createAssessmentResult,
    deleteAssessmentResult,
    getAssessmentAvailability,
    getAllAssessmentResults,
    getAssessmentQuestions,
    getAssessmentResultById,
    getAssessmentResultBySlug,
    reanalyzeAssessment,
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
router.post('/:assessmentId/reanalyze', reanalyzeAssessment);

router.get('/', getAllAssessmentResults);

router.get('/by-assessment/:slug/:resultSlug', getAssessmentResultBySlug);
router.get('/by-assessment/:slug', getAssessmentResultBySlug);

router.get('/:assessmentId', getAssessmentResultById);

router.delete('/:assessmentId', deleteAssessmentResult);

export default router;
