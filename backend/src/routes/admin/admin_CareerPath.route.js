import express from 'express';

import {
    activateCareerPath,
    createCareerPath,
    deactivateCareerPath,
    deleteCareerPath,
    getAllCareerPaths,
    getCareerPathById,
    suspendCareerPath,
    updateCareerPath,
} from '../../controllers/admin/admin_CareerPath.controller.js';

import adminAuthMiddleware from '../../middlewares/admin/admin_Auth.middleware.js';

const router = express.Router();

// All routes require Admin authentication
router.use(adminAuthMiddleware);

// ==========================================
// CAREER PATH MANAGEMENT ROUTES
// ==========================================

// 1. Create Career Path
router.post('/', createCareerPath);

// 2. Get All Career Paths
router.get('/', getAllCareerPaths);

// 3. Get Career Path By ID
router.get('/:careerPathId', getCareerPathById);

// 4. Update Career Path
router.patch('/:careerPathId', updateCareerPath);

// 5. Deactivate Career Path
router.patch('/:careerPathId/deactivate', deactivateCareerPath);

// 6. Delete Career Path
router.delete('/:careerPathId', deleteCareerPath);

// 7. Suspend Career Path
router.patch('/:careerPathId/suspend', suspendCareerPath);

// 8. Activate Career Path
router.patch('/:careerPathId/activate', activateCareerPath);

export default router;
