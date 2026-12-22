
import { Router } from 'express';

import {
    createUniversity,
    getAllUniversities,
    getUniversityById,
    updateUniversity,
    deleteUniversity,
    suspendUniversity,
    activateUniversity,
} from '../../controllers/admin/admin_University.controller.js';

import adminAuthMiddleware from '../../middlewares/admin/admin_Auth.middleware.js';

const router = Router();

// ==========================================
// ADMIN UNIVERSITY MANAGEMENT ROUTES
// ==========================================

// PROTECT ALL ROUTES
router.use(adminAuthMiddleware);

// ==========================================
// 1. CREATE UNIVERSITY
// ==========================================
router.post('/', createUniversity);

// ==========================================
// 2. GET ALL UNIVERSITIES
// ==========================================
router.get('/', getAllUniversities);

// ==========================================
// 3. GET UNIVERSITY BY ID
// ==========================================
router.get('/:universityId', getUniversityById);

// ==========================================
// 4. UPDATE UNIVERSITY
// ==========================================
router.patch('/:universityId', updateUniversity);

// ==========================================
// 5. DELETE (DEACTIVATE) UNIVERSITY
// ==========================================
router.delete('/:universityId', deleteUniversity);

// ==========================================
// 6. SUSPEND UNIVERSITY
// ==========================================
router.patch('/:universityId/suspend', suspendUniversity);

// ==========================================
// 7. ACTIVATE UNIVERSITY
// ==========================================
router.patch('/:universityId/activate', activateUniversity);

export default router;
