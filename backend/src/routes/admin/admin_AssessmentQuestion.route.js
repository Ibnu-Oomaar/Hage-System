import express from 'express';

import {
    activateAssessmentQuestion,
    createAssessmentQuestion,
    deactivateAssessmentQuestion,
    deleteAssessmentQuestion,
    getAllAssessmentQuestions,
    getAssessmentQuestionById,
    updateAssessmentQuestion,
} from '../../controllers/admin/admin_AssessmentQuestion.controller.js';
import {
    getCurrentAssessmentSettings,
    updateCurrentAssessmentSettings,
} from '../../controllers/admin/admin_Assessment.controller.js';

import adminAuthMiddleware from '../../middlewares/admin/admin_Auth.middleware.js';

const router = express.Router();

// ADMIN AUTHENTICATION
router.use(adminAuthMiddleware);

// ASSESSMENT QUESTION ROUTES
router.get('/settings/current', getCurrentAssessmentSettings);

router.patch('/settings/current', updateCurrentAssessmentSettings);

router.post('/', createAssessmentQuestion);

router.get('/', getAllAssessmentQuestions);

router.get('/:questionId', getAssessmentQuestionById);

router.patch('/:questionId', updateAssessmentQuestion);

router.patch('/:questionId/deactivate', deactivateAssessmentQuestion);

router.patch('/:questionId/activate', activateAssessmentQuestion);

router.delete('/:questionId', deleteAssessmentQuestion);

export default router;
