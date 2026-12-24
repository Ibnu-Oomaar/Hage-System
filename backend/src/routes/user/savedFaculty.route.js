import express from 'express';

import {
    getSavedFaculties,
    getSavedFacultyByFacultyId,
    removeSavedFaculty,
    saveFaculty,
} from '../../controllers/user/savedFaculty.controller.js';

import userAuthMiddleware from '../../middlewares/user/user_Auth.middleware.js';

const router = express.Router();

// All routes require student authentication
router.use(userAuthMiddleware);

// Save a faculty
router.post('/:facultyId', saveFaculty);

// Get all saved faculties
router.get('/', getSavedFaculties);

// Get a specific saved faculty
router.get('/:facultyId', getSavedFacultyByFacultyId);

// Remove a saved faculty
router.delete('/:facultyId', removeSavedFaculty);

export default router;