
import { Router } from 'express';

import {
    userRegister,
    userVerifyEmail,
    userResendVerificationCode,
    userLogin,
    userGoogleLogin,
    userLogout,
    getUserProfile,
    userForgotPassword,
    userVerifyResetCode,
    userResetPassword,
    userChangePassword,
} from '../../controllers/user/user_Auth.controller.js';

import authMiddleware from '../../middlewares/user/user_Auth.middleware.js';

const router = Router();

// ==========================================
// PUBLIC AUTHENTICATION ROUTES
// ==========================================

// 1. USER REGISTRATION
router.post('/register', userRegister);

// 2. EMAIL VERIFICATION
router.post('/verify-email', userVerifyEmail);

// 3. RESEND EMAIL VERIFICATION CODE
router.post('/resend-verification-code', userResendVerificationCode);

// 4. USER LOGIN
router.post('/login', userLogin);

// 5. GOOGLE AUTHENTICATION
router.post('/google-login', userGoogleLogin);

// 6. FORGOT PASSWORD
router.post('/forgot-password', userForgotPassword);

// 7. VERIFY PASSWORD RESET CODE
router.post('/verify-reset-code', userVerifyResetCode);

// 8. RESET PASSWORD
router.post('/reset-password', userResetPassword);

// ==========================================
// PROTECTED AUTHENTICATION ROUTES
// ==========================================

// 9. USER LOGOUT
router.post('/logout', authMiddleware, userLogout);

// 10. GET USER PROFILE
router.get('/profile', authMiddleware, getUserProfile);

// 11. CHANGE USER PASSWORD
router.patch('/change-password', authMiddleware, userChangePassword);

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
