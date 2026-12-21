
import { Router } from 'express';

import {
    adminLogin,
    adminLogout,
    getAdminProfile,
    adminForgotPassword,
    adminResetPassword,
    adminChangePassword,
    adminVerifyEmail,
    adminResendVerification,
} from '../../controllers/admin/admin_Auth.controller.js';

import adminAuthMiddleware from '../../middlewares/admin/admin_Auth.middleware.js';

const router = Router();


// ==========================================
// PUBLIC ADMIN AUTHENTICATION ROUTES
// ==========================================

// 1. ADMIN LOGIN
router.post('/login', adminLogin);

// 2. ADMIN FORGOT PASSWORD
router.post('/forgot-password', adminForgotPassword);

// 3. ADMIN RESET PASSWORD
router.post('/reset-password', adminResetPassword);

// 4. ADMIN EMAIL VERIFICATION
router.post('/verify-email', adminVerifyEmail);

// 5. ADMIN RESEND VERIFICATION CODE
router.post('/resend-verification', adminResendVerification);


// ==========================================
// PROTECTED ADMIN AUTHENTICATION ROUTES
// ==========================================

// 6. ADMIN LOGOUT
router.post('/logout', adminAuthMiddleware, adminLogout);

// 7. GET ADMIN PROFILE
router.get('/profile', adminAuthMiddleware, getAdminProfile);

// 8. ADMIN CHANGE PASSWORD
router.patch('/change-password', adminAuthMiddleware, adminChangePassword);


// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
