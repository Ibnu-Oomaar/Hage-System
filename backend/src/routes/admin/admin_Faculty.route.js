
import express from 'express';

import {
    createFaculty,
    getAllFaculties,
    getFacultyById,
    updateFaculty,
    deactivateFaculty,
    suspendFaculty,
    activateFaculty,
} from '../../controllers/admin/admin_Faculty.controller.js';

import adminAuthMiddleware from '../../middlewares/admin_Auth.middleware.js';

const router = express.Router();

// Protect all Faculty Management routes
router.use(adminAuthMiddleware);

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

// 6. SUSPEND FACULTY
router.patch('/:facultyId/suspend', suspendFaculty);

// 7. ACTIVATE FACULTY
router.patch('/:facultyId/activate', activateFaculty);

export default router;
