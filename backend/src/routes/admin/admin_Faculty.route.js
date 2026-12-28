import express from 'express';

import {
    activateFaculty,
    createFaculty,
    deactivateFaculty,
    deleteFaculty,
    getAllFaculties,
    getFacultyById,
    suspendFaculty,
    updateFaculty,
} from '../../controllers/admin/admin_Faculty.controller.js';

import adminAuthMiddleware from '../../middlewares/admin/admin_Auth.middleware.js';
// ==========================================
// EXPRESS ROUTER
// ==========================================

const router = express.Router();

// ==========================================
// ADMIN AUTHENTICATION
// ==========================================

router.use(adminAuthMiddleware);

// ==========================================
// FACULTY MANAGEMENT ROUTES
// ==========================================

// 1. CREATE FACULTY
router.post('/', createFaculty);

// 2. GET ALL FACULTIES
router.get('/', getAllFaculties);

// 3. GET FACULTY BY ID
router.get('/:facultyId', getFacultyById);

// 4. UPDATE FACULTY
router.patch('/:facultyId', updateFaculty);

// 5. DEACTIVATE FACULTY
router.patch('/:facultyId/deactivate', deactivateFaculty);

// 6. DELETE FACULTY
router.delete('/:facultyId', deleteFaculty);

// 7. SUSPEND FACULTY
router.patch('/:facultyId/suspend', suspendFaculty);

// 8. ACTIVATE FACULTY
router.patch('/:facultyId/activate', activateFaculty);

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
