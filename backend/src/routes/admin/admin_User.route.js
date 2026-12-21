
import { Router } from 'express';

import {
    getAllUsers,
    getUserById,
    updateUser,
    suspendUser,
    activateUser,
    deleteUser,
} from '../../controllers/admin/admin_User.controller.js';

import adminAuthMiddleware from '../../middlewares/admin/admin_Auth.middleware.js';

const router = Router();


// ==========================================
// ADMIN USER MANAGEMENT ROUTES
// ==========================================

// PROTECT ALL ADMIN USER MANAGEMENT ROUTES
router.use(adminAuthMiddleware);


// 1. GET ALL USERS
router.get('/', getAllUsers);

// 2. GET USER BY ID
router.get('/:userId', getUserById);

// 3. UPDATE USER
router.patch('/:userId', updateUser);

// 4. SUSPEND USER
router.patch('/:userId/suspend', suspendUser);

// 5. ACTIVATE USER
router.patch('/:userId/activate', activateUser);

// 6. DELETE USER (SOFT DELETE)
router.delete('/:userId', deleteUser);


// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
