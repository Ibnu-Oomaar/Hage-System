import express from 'express';

import {
    createCareerAdvisor,
    getAllCareerAdvisors,
    getCareerAdvisorById,
    updateCareerAdvisor,
    deactivateCareerAdvisor,
    suspendCareerAdvisor,
    activateCareerAdvisor,
} from '../../controllers/admin/admin_CareerAdvisor.controller.js';

import adminAuthMiddleware from '../../middlewares/admin/admin_Auth.middleware.js';

const router = express.Router();

// All routes require ADMIN authentication
router.use(adminAuthMiddleware);

// Create career advisor
router.post('/', createCareerAdvisor);

// Get all career advisors
router.get('/', getAllCareerAdvisors);

// Get career advisor by ID
router.get('/:advisorId', getCareerAdvisorById);

// Update career advisor
router.patch('/:advisorId', updateCareerAdvisor);

// Deactivate career advisor
router.patch('/:advisorId/deactivate', deactivateCareerAdvisor);

// Suspend career advisor
router.patch('/:advisorId/suspend', suspendCareerAdvisor);

// Activate career advisor
router.patch('/:advisorId/activate', activateCareerAdvisor);

export default router;