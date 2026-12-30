import User from '../../schema/user.schema.js';
import jwt from 'jsonwebtoken';
import transporter, { sendVerificationCode } from '../../utils/emailService.js';
import {
    EMAIL_VERIFICATION_COOLDOWN_MS,
    generateVerificationCode,
    hashVerificationCode,
    isGmailAddress,
    matchesVerificationCode,
    normalizeEmail,
} from '../../utils/emailPolicy.js';

// 1. ADMIN LOGIN
export const adminLogin = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        // 1. VALIDATE REQUIRED FIELDS
        if (
            !email ||
            !password ||
            typeof email !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide your email and password.',
            });
        }

        // 2. NORMALIZE EMAIL
        const normalizedEmail = normalizeEmail(email);

        if (!isGmailAddress(normalizedEmail)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid Gmail address.',
            });
        }

        // 3. FIND ADMIN ACCOUNT
        const admin = await User.findOne({
            email: normalizedEmail,
            role: 'ADMIN',
        }).select('+password');

        if (!admin) {
            return res.status(401).json({
                isSuccess: false,
                message: 'Oops! Invalid email or password.',
            });
        }

        // 4. CHECK ACCOUNT STATUS
        if (admin.status !== 'ACTIVE') {
            return res.status(403).json({
                isSuccess: false,
                message: 'Sorry, your admin account is not active.',
            });
        }

        // 5. CHECK EMAIL VERIFICATION
        if (!admin.isEmailVerified) {
            return res.status(403).json({
                isSuccess: false,
                message: 'Sorry, your email address has not been verified.',
            });
        }

        // 6. CHECK PASSWORD EXISTENCE
        if (!admin.password) {
            return res.status(401).json({
                isSuccess: false,
                message: 'Oops! Invalid email or password.',
            });
        }

        // 7. VERIFY ADMIN PASSWORD
        const isPasswordCorrect = await admin.comparePassword(password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                isSuccess: false,
                message: 'Oops! Invalid email or password.',
            });
        }

        // 8. UPDATE LAST LOGIN
        admin.lastLoginAt = new Date();
        await admin.save();

        // 9. GENERATE ADMIN JWT
        const token = jwt.sign(
            {
                id: admin._id,
                role: admin.role,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '7d',
            }
        );

        // 10. SET ADMIN AUTHENTICATION COOKIE
        res.cookie('hageAdminToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        // 11. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Admin login successful.',
            admin: {
                id: admin._id,
                firstName: admin.firstName,
                lastName: admin.lastName,
                fullName: admin.fullName,
                email: admin.email,
                role: admin.role,
                status: admin.status,
                profile: admin.profile,
            },
        });

    } catch (error) {
        console.error('Admin Login Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while logging in.',
        });
    }
};

//
// 2. ADMIN LOGOUT
export const adminLogout = async (req, res) => {
    try {
        // 1. CLEAR ADMIN AUTHENTICATION COOKIE
        res.clearCookie('hageAdminToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        });

        // 2. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Admin logged out successfully.',
        });

    } catch (error) {
        console.error('Admin Logout Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while logging out.',
        });
    }
};



// 3. GET ADMIN PROFILE
export const getAdminProfile = async (req, res) => {
    try {
        // 1. FIND AUTHENTICATED ADMIN
        const admin = await User.findOne({
            _id: req.user.id,
            role: 'ADMIN',
            status: 'ACTIVE',
        }).select(
            'firstName lastName email phone role status isEmailVerified authProvider profile createdAt lastLoginAt'
        );

        // 2. CHECK ADMIN EXISTENCE
        if (!admin) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Oops! Admin account could not be found.',
            });
        }

        // 3. SEND ADMIN PROFILE
        return res.status(200).json({
            isSuccess: true,
            message: 'Admin profile retrieved successfully.',
            admin: {
                id: admin._id,
                firstName: admin.firstName,
                lastName: admin.lastName,
                fullName: admin.fullName,
                email: admin.email,
                phone: admin.phone,
                role: admin.role,
                status: admin.status,
                isEmailVerified: admin.isEmailVerified,
                authProvider: admin.authProvider,
                profile: admin.profile,
                createdAt: admin.createdAt,
                lastLoginAt: admin.lastLoginAt,
            },
        });

    } catch (error) {
        console.error('Get Admin Profile Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while retrieving your profile.',
        });
    }
};



// 4. ADMIN FORGOT PASSWORD
export const adminForgotPassword = async (req, res) => {
    try {
        const { email } = req.body || {};

        // 1. VALIDATE EMAIL
        if (!isGmailAddress(email)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid Gmail address.',
            });
        }

        // 2. NORMALIZE EMAIL
        const normalizedEmail = normalizeEmail(email);

        // 3. FIND ADMIN ACCOUNT
        const admin = await User.findOne({
            email: normalizedEmail,
            role: 'ADMIN',
        }).select(
            '+passwordResetCodeHash +passwordResetExpires +passwordResetAttempts +passwordResetLastSentAt'
        );

        // 4. GENERIC RESPONSE IF ADMIN DOES NOT EXIST
        if (!admin || admin.status !== 'ACTIVE') {
            return res.status(200).json({
                isSuccess: true,
                message: 'If an eligible admin account exists, a password reset code will be sent.',
            });
        }

        // 5. CHECK EMAIL VERIFICATION
        if (!admin.isEmailVerified) {
            return res.status(403).json({
                isSuccess: false,
                message: 'Sorry, your admin email address has not been verified.',
            });
        }

        // 6. CHECK RESEND COOLDOWN
        const cooldown = 60 * 1000;

        if (
            admin.passwordResetLastSentAt &&
            Date.now() - admin.passwordResetLastSentAt.getTime() < cooldown
        ) {
            return res.status(429).json({
                isSuccess: false,
                message: 'Oops! Please wait before requesting another reset code.',
            });
        }

        // 7. GENERATE 6-DIGIT OTP
        const resetCode = generateVerificationCode();

        // 8. HASH OTP
        const resetCodeHash = hashVerificationCode(resetCode);

        // 9. SAVE RESET INFORMATION
        admin.passwordResetCodeHash = resetCodeHash;
        admin.passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000);
        admin.passwordResetAttempts = 0;
        admin.passwordResetLastSentAt = new Date();

        await admin.save();

        // 10. SEND OTP EMAIL
        await transporter.sendMail({
            from: process.env.EMAIL_FROM,
            to: admin.email,
            subject: 'HAGE - Admin Password Reset Code',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
                    <h2>HAGE Admin Password Reset</h2>
                    <p>Hello ${admin.firstName},</p>
                    <p>Use the following code to reset your admin password:</p>
                    <h1 style="letter-spacing: 8px;">${resetCode}</h1>
                    <p>This code expires in 10 minutes.</p>
                    <p>If you did not request this code, please ignore this email.</p>
                    <p>HAGE Security Team</p>
                </div>
            `,
        });

        // 11. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'If an eligible admin account exists, a password reset code will be sent.',
        });

    } catch (error) {
        console.error('Admin Forgot Password Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while requesting a password reset.',
        });
    }
};



// 5. ADMIN RESET PASSWORD
export const adminResetPassword = async (req, res) => {
    try {
        const {
            email,
            code,
            newPassword,
            confirmPassword,
        } = req.body || {};

        // 1. VALIDATE REQUIRED FIELDS
        if (
            !email ||
            !code ||
            !newPassword ||
            !confirmPassword ||
            typeof email !== 'string' ||
            typeof code !== 'string' ||
            typeof newPassword !== 'string' ||
            typeof confirmPassword !== 'string'
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide all required fields.',
            });
        }

        // 2. NORMALIZE EMAIL
        const normalizedEmail = normalizeEmail(email);

        if (!isGmailAddress(normalizedEmail)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid Gmail address.',
            });
        }

        // 3. VALIDATE OTP FORMAT
        const normalizedCode = code.trim();

        if (!/^\d{6}$/.test(normalizedCode)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid 6-digit verification code.',
            });
        }

        // 4. VALIDATE PASSWORD LENGTH
        if (newPassword.length < 8) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Sorry, your new password must contain at least 8 characters.',
            });
        }

        // 5. CHECK PASSWORD CONFIRMATION
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Your new password and confirmation do not match.',
            });
        }

        // 6. FIND ADMIN ACCOUNT
        const admin = await User.findOne({
            email: normalizedEmail,
            role: 'ADMIN',
            status: 'ACTIVE',
        }).select(
            '+passwordResetCodeHash +passwordResetExpires +passwordResetAttempts'
        );

        if (!admin || !admin.isEmailVerified) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Invalid or expired password reset request.',
            });
        }

        // 7. CHECK RESET CODE EXISTENCE
        if (!admin.passwordResetCodeHash || !admin.passwordResetExpires) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Invalid or expired password reset request.',
            });
        }

        // 8. CHECK CODE EXPIRATION
        if (admin.passwordResetExpires < new Date()) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Sorry, your verification code has expired. Please request a new one.',
            });
        }

        // 9. CHECK MAXIMUM VERIFICATION ATTEMPTS
        if (admin.passwordResetAttempts >= 5) {
            return res.status(429).json({
                isSuccess: false,
                message: 'Oops! Maximum verification attempts reached. Please request a new code.',
            });
        }

        // 10. HASH SUBMITTED OTP
        const isCodeValid = matchesVerificationCode(
            normalizedCode,
            admin.passwordResetCodeHash
        );

        if (!isCodeValid) {
            admin.passwordResetAttempts += 1;
            await admin.save();

            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! The verification code is incorrect.',
            });
        }

        // 12. UPDATE ADMIN PASSWORD
        admin.password = newPassword;
        admin.passwordChangedAt = new Date();

        // 13. UPDATE AUTH PROVIDER
        if (admin.authProvider === 'GOOGLE') {
            admin.authProvider = 'BOTH';
        }

        // 14. CLEAR PASSWORD RESET DATA
        admin.passwordResetCodeHash = undefined;
        admin.passwordResetExpires = undefined;
        admin.passwordResetAttempts = 0;
        admin.passwordResetLastSentAt = undefined;
        admin.passwordResetTokenHash = undefined;
        admin.passwordResetTokenExpires = undefined;

        // 15. SAVE ADMIN
        await admin.save();

        // 16. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Admin password has been reset successfully. Please log in with your new password.',
        });

    } catch (error) {
        console.error('Admin Reset Password Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while resetting the admin password.',
        });
    }
};


// 6. ADMIN CHANGE PASSWORD
export const adminChangePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;

        // 1. VALIDATE REQUIRED FIELDS
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide all required password fields.',
            });
        }

        // 2. VALIDATE NEW PASSWORD LENGTH
        if (newPassword.length < 8) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Sorry, your new password must contain at least 8 characters.',
            });
        }

        // 3. CHECK PASSWORD CONFIRMATION
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Your new password and confirmation do not match.',
            });
        }

        // 4. PREVENT REUSING CURRENT PASSWORD
        if (currentPassword === newPassword) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Sorry, your new password must be different from your current password.',
            });
        }

        // 5. FIND AUTHENTICATED ADMIN
        const admin = await User.findOne({
            _id: req.user.id,
            role: 'ADMIN',
        }).select('+password');

        if (!admin) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Oops! Admin account could not be found.',
            });
        }

        // 6. CHECK ACCOUNT STATUS
        if (admin.status !== 'ACTIVE') {
            return res.status(403).json({
                isSuccess: false,
                message: 'Sorry, your admin account is not active.',
            });
        }

        // 7. CHECK EXISTING PASSWORD
        if (!admin.password) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Your account does not have a password. Please use password reset.',
            });
        }

        // 8. VERIFY CURRENT PASSWORD
        const isPasswordCorrect = await admin.comparePassword(currentPassword);

        if (!isPasswordCorrect) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Your current password is incorrect.',
            });
        }

        // 9. UPDATE ADMIN PASSWORD
        admin.password = newPassword;
        admin.passwordChangedAt = new Date();

        // 10. CLEAR PASSWORD RESET DATA
        admin.passwordResetCodeHash = undefined;
        admin.passwordResetExpires = undefined;
        admin.passwordResetAttempts = 0;
        admin.passwordResetLastSentAt = undefined;
        admin.passwordResetTokenHash = undefined;
        admin.passwordResetTokenExpires = undefined;

        // 11. SAVE ADMIN
        await admin.save();

        // 12. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Admin password changed successfully.',
        });

    } catch (error) {
        console.error('Admin Change Password Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while changing the admin password.',
        });
    }
};



// 7. ADMIN VERIFY EMAIL
export const adminVerifyEmail = async (req, res) => {
    try {
        const { email, code } = req.body || {};

        // 1. VALIDATE REQUIRED FIELDS
        if (
            !email ||
            !code ||
            typeof email !== 'string' ||
            typeof code !== 'string'
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide your email and verification code.',
            });
        }

        // 2. NORMALIZE EMAIL
        const normalizedEmail = normalizeEmail(email);

        if (!isGmailAddress(normalizedEmail)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid Gmail address.',
            });
        }

        // 3. VALIDATE OTP FORMAT
        const normalizedCode = code.trim();

        if (!/^\d{6}$/.test(normalizedCode)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid 6-digit verification code.',
            });
        }

        // 4. FIND ADMIN ACCOUNT
        const admin = await User.findOne({
            email: normalizedEmail,
            role: 'ADMIN',
        }).select(
            '+emailVerificationCodeHash +emailVerificationExpires +emailVerificationAttempts +emailVerificationDeliveryPending'
        );

        if (!admin) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Oops! Admin account could not be found.',
            });
        }

        // 5. CHECK EMAIL VERIFICATION STATUS
        if (admin.isEmailVerified) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Your email address has already been verified.',
            });
        }

        // 6. CHECK OTP EXISTENCE
        if (
            !admin.emailVerificationCodeHash ||
            !admin.emailVerificationExpires ||
            admin.emailVerificationDeliveryPending
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! No active verification code was found. Please request a new code.',
            });
        }

        // 7. CHECK OTP EXPIRATION
        if (admin.emailVerificationExpires.getTime() <= Date.now()) {
            const expiredAt = new Date(Date.now());

            await User.updateOne(
                {
                    _id: admin._id,
                    role: 'ADMIN',
                    emailVerificationCodeHash: admin.emailVerificationCodeHash,
                    emailVerificationExpires: { $lte: expiredAt },
                },
                {
                    $unset: {
                        emailVerificationCodeHash: 1,
                        emailVerificationExpires: 1,
                    },
                    $set: {
                        emailVerificationAttempts: 0,
                        emailVerificationDeliveryPending: false,
                    },
                }
            );

            return res.status(400).json({
                isSuccess: false,
                message: 'Sorry, your verification code has expired. Please request a new code.',
            });
        }

        // 8. CHECK MAXIMUM ATTEMPTS
        if (admin.emailVerificationAttempts >= 5) {
            return res.status(429).json({
                isSuccess: false,
                message: 'Oops! Maximum verification attempts reached. Please request a new code.',
            });
        }

        const isCodeValid = matchesVerificationCode(
            normalizedCode,
            admin.emailVerificationCodeHash
        );

        if (!isCodeValid) {
            const failedAttempt = await User.findOneAndUpdate(
                {
                    _id: admin._id,
                    role: 'ADMIN',
                    isEmailVerified: false,
                    emailVerificationCodeHash: admin.emailVerificationCodeHash,
                    emailVerificationExpires: { $gt: new Date(Date.now()) },
                    emailVerificationAttempts: { $lt: 5 },
                    emailVerificationDeliveryPending: { $ne: true },
                },
                { $inc: { emailVerificationAttempts: 1 } },
                { new: true }
            ).select('+emailVerificationAttempts');

            if (!failedAttempt) {
                return res.status(429).json({
                    isSuccess: false,
                    message: 'Oops! The verification code is no longer active. Please request a new one.',
                });
            }

            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! The verification code is incorrect.',
            });
        }

        const verifiedAdmin = await User.findOneAndUpdate(
            {
                _id: admin._id,
                role: 'ADMIN',
                isEmailVerified: false,
                emailVerificationCodeHash: admin.emailVerificationCodeHash,
                emailVerificationExpires: { $gt: new Date(Date.now()) },
                emailVerificationAttempts: { $lt: 5 },
                emailVerificationDeliveryPending: { $ne: true },
            },
            {
                $set: {
                    isEmailVerified: true,
                    emailVerificationAttempts: 0,
                    emailVerificationDeliveryPending: false,
                },
                $unset: {
                    emailVerificationCodeHash: 1,
                    emailVerificationExpires: 1,
                    emailVerificationLastSentAt: 1,
                },
            },
            { new: true }
        ).select('_id');

        if (!verifiedAdmin) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! The verification code is no longer active. Please request a new one.',
            });
        }

        // 14. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'Admin email address verified successfully.',
        });

    } catch (error) {
        console.error('Admin Verify Email Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while verifying the admin email.',
        });
    }
};



export const adminResendVerification = async (req, res) => {
    try {
        const { email } = req.body || {};

        // 1. VALIDATE EMAIL
        if (!isGmailAddress(email)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid Gmail address.',
            });
        }

        // 2. NORMALIZE EMAIL
        const normalizedEmail = normalizeEmail(email);

        // 3. FIND ADMIN
        const admin = await User.findOne({
            email: normalizedEmail,
            role: 'ADMIN',
            status: 'ACTIVE',
        }).select('+emailVerificationLastSentAt');

        if (!admin) {
            return res.status(200).json({
                isSuccess: true,
                message: 'If an eligible admin account exists, a verification code will be sent.',
            });
        }

        // 4. CHECK VERIFICATION STATUS
        if (admin.isEmailVerified) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Your email address has already been verified.',
            });
        }

        // 5. CHECK RESEND COOLDOWN (60 SECONDS)
        const cooldown = EMAIL_VERIFICATION_COOLDOWN_MS;

        if (
            admin.emailVerificationLastSentAt &&
            Date.now() - admin.emailVerificationLastSentAt.getTime() < cooldown
        ) {
            return res.status(429).json({
                isSuccess: false,
                message: 'Oops! Please wait before requesting another verification code.',
            });
        }

        // 6. GENERATE AND SEND A NEW VERIFICATION CODE
        const verificationEmailSent = await sendVerificationCode(admin);

        if (!verificationEmailSent) {
            return res.status(429).json({
                isSuccess: false,
                message: 'Oops! Please wait before requesting another verification code.',
            });
        }

        // 7. SUCCESS RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: 'If an eligible admin account exists, a verification code will be sent.',
        });

    } catch (error) {
        console.error('Admin Resend Verification Error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while resending the verification code.',
        });
    }
};
