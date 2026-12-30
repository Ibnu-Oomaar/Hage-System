import User from '../../schema/user.schema.js';
import crypto from 'crypto';
import transporter, { sendVerificationCode } from '../../utils/emailService.js';
import {
    EMAIL_VERIFICATION_COOLDOWN_MS,
    generateVerificationCode,
    hashVerificationCode,
    isGmailAddress,
    matchesVerificationCode,
    normalizeEmail,
} from '../../utils/emailPolicy.js';

import { OAuth2Client } from "google-auth-library";

import jwt from "jsonwebtoken";

const googleClient = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID
);

// 1. USER REGISTER
export const userRegister = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            email,
            password,
        } = req.body || {};

        // CHECK REQUIRED FIELDS
        if (!firstName || !lastName || !email || !password) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! All fields are required.',
            });
        }

        // VALIDATE INPUT TYPES
        if (
            typeof firstName !== 'string' ||
            typeof lastName !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Invalid input data. Please check your information.',
            });
        }

        // NORMALIZE INPUT
        const normalizedFirstName = firstName.trim();
        const normalizedLastName = lastName.trim();
        const normalizedEmail = normalizeEmail(email);

        // VALIDATE NAMES
        if (
            normalizedFirstName.length < 2 ||
            normalizedLastName.length < 2
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! First name and last name must contain at least 2 characters.',
            });
        }

        // VALIDATE EMAIL
        if (!isGmailAddress(normalizedEmail)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid Gmail address.',
            });
        }

        // VALIDATE PASSWORD
        if (password.length < 8) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Your password must contain at least 8 characters.',
            });
        }

        // CHECK EXISTING ACCOUNT
        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                isSuccess: false,
                message: 'Sorry, an account with this email address already exists.',
            });
        }

        // CREATE NEW USER
        const newUser = await User.create({
            firstName: normalizedFirstName,
            lastName: normalizedLastName,
            email: normalizedEmail,
            password,

            // PUBLIC REGISTRATION CAN ONLY CREATE USER
            role: 'USER',

            authProvider: 'LOCAL',
            status: 'ACTIVE',

            isEmailVerified: false,
        });

        // SEND EMAIL VERIFICATION CODE
        const verificationEmailSent = await sendVerificationCode(newUser, {
            enforceCooldown: false,
        });

        if (!verificationEmailSent) {
            throw new Error('Verification email could not be issued.');
        }

        return res.status(201).json({
            isSuccess: true,
            message: 'Your account has been created successfully! Please check your email for the verification code.',

            user: {
                id: newUser._id,
                firstName: newUser.firstName,
                lastName: newUser.lastName,
                email: newUser.email,
                isEmailVerified: newUser.isEmailVerified,
            },
        });

    } catch (error) {
        console.error('User registration error:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                isSuccess: false,
                message: 'Sorry, this email address is already registered.',
            });
        }

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while creating your account. Please try again later.',
        });
    }
};



// 2. USER VERIFY EMAIL
export const userVerifyEmail = async (req, res) => {
    try {
        const { email, code } = req.body || {};

        // CHECK REQUIRED FIELDS
        if (!email || !code) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Email and verification code are required.',
            });
        }

        // VALIDATE INPUT TYPES
        if (
            typeof email !== 'string' ||
            typeof code !== 'string'
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Invalid verification details.',
            });
        }

        // NORMALIZE INPUT
        const normalizedEmail = normalizeEmail(email);
        const normalizedCode = code.trim();

        if (!isGmailAddress(normalizedEmail)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid Gmail address.',
            });
        }

        // VALIDATE OTP FORMAT
        if (!/^\d{6}$/.test(normalizedCode)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! The verification code must contain exactly 6 digits.',
            });
        }

        // FIND USER
        const user = await User.findOne({
            email: normalizedEmail,
            role: 'USER',
        }).select(
            '+emailVerificationCodeHash +emailVerificationExpires +emailVerificationAttempts +emailVerificationDeliveryPending'
        );

        if (!user) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Sorry, we could not find an account with this email address.',
            });
        }

        // CHECK EMAIL VERIFICATION STATUS
        if (user.isEmailVerified) {
            return res.status(200).json({
                isSuccess: true,
                message: 'Your email address has already been verified.',
            });
        }

        // CHECK OTP EXISTENCE
        if (
            !user.emailVerificationCodeHash ||
            !user.emailVerificationExpires ||
            user.emailVerificationDeliveryPending
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! No active verification code found. Please request a new one.',
            });
        }

        // CHECK OTP EXPIRATION
        if (user.emailVerificationExpires.getTime() <= Date.now()) {
            const expiredAt = new Date(Date.now());

            await User.updateOne(
                {
                    _id: user._id,
                    role: 'USER',
                    emailVerificationCodeHash: user.emailVerificationCodeHash,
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
                message: 'Oops! Your verification code has expired. Please request a new one.',
            });
        }

        // CHECK MAXIMUM ATTEMPTS
        if (user.emailVerificationAttempts >= 5) {
            return res.status(429).json({
                isSuccess: false,
                message: 'Oops! You have exceeded the maximum verification attempts. Please request a new code.',
            });
        }

        const isCodeValid = matchesVerificationCode(
            normalizedCode,
            user.emailVerificationCodeHash
        );

        // INVALID OTP
        if (!isCodeValid) {
            const failedAttempt = await User.findOneAndUpdate(
                {
                    _id: user._id,
                    role: 'USER',
                    isEmailVerified: false,
                    emailVerificationCodeHash: user.emailVerificationCodeHash,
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
                message: 'Oops! The verification code you entered is incorrect.',
                remainingAttempts: Math.max(
                    0,
                    5 - failedAttempt.emailVerificationAttempts
                ),
            });
        }

        const verifiedUser = await User.findOneAndUpdate(
            {
                _id: user._id,
                role: 'USER',
                isEmailVerified: false,
                emailVerificationCodeHash: user.emailVerificationCodeHash,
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

        if (!verifiedUser) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! The verification code is no longer active. Please request a new one.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'Congratulations! Your email address has been successfully verified.',
        });

    } catch (error) {
        console.error('User email verification error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while verifying your email. Please try again later.',
        });
    }
};


// 3. USER RESEND VERIFICATION CODE
export const userResendVerificationCode = async (req, res) => {
    try {
        const { email } = req.body || {};

        // CHECK REQUIRED FIELD
        if (!email) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Email address is required.',
            });
        }

        // VALIDATE EMAIL TYPE
        if (typeof email !== 'string') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Invalid email address.',
            });
        }

        // NORMALIZE EMAIL
        const normalizedEmail = normalizeEmail(email);

        // VALIDATE EMAIL FORMAT
        if (!isGmailAddress(normalizedEmail)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid Gmail address.',
            });
        }

        // FIND USER
        const user = await User.findOne({
            email: normalizedEmail,
            role: 'USER',
        }).select('+emailVerificationLastSentAt');

        if (!user) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Sorry, we could not find an account with this email address.',
            });
        }

        // CHECK EMAIL VERIFICATION STATUS
        if (user.isEmailVerified) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Your email address is already verified.',
            });
        }

        // CHECK RESEND COOLDOWN (60 SECONDS)
        const cooldown = EMAIL_VERIFICATION_COOLDOWN_MS;

        if (user.emailVerificationLastSentAt) {
            const timeSinceLastSent =
                Date.now() - user.emailVerificationLastSentAt.getTime();

            if (timeSinceLastSent < cooldown) {
                const remainingSeconds = Math.ceil(
                    (cooldown - timeSinceLastSent) / 1000
                );

                return res.status(429).json({
                    isSuccess: false,
                    message: `Oops! Please wait ${remainingSeconds} seconds before requesting another code.`,
                    remainingSeconds,
                });
            }
        }

        // GENERATE AND SEND NEW OTP
        const verificationEmailSent = await sendVerificationCode(user);

        if (!verificationEmailSent) {
            return res.status(429).json({
                isSuccess: false,
                message: 'Oops! Please wait before requesting another verification code.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'A new verification code has been sent to your email address. Please check your inbox.',
        });

    } catch (error) {
        console.error('Resend verification code error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while sending your verification code. Please try again later.',
        });
    }
};



// 4. USER LOGIN
export const userLogin = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        // CHECK REQUIRED FIELDS
        if (!email || !password) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Email and password are required.',
            });
        }

        // VALIDATE INPUT TYPES
        if (
            typeof email !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Invalid login information.',
            });
        }

        // NORMALIZE EMAIL
        const normalizedEmail = normalizeEmail(email);

        if (!isGmailAddress(normalizedEmail)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid Gmail address.',
            });
        }

        // FIND USER
        const user = await User.findOne({
            email: normalizedEmail,
            role: 'USER',
        }).select('+password');

        if (!user) {
            return res.status(401).json({
                isSuccess: false,
                message: 'Oops! Invalid email or password.',
            });
        }

        // CHECK EMAIL VERIFICATION
        if (!user.isEmailVerified) {
            return res.status(403).json({
                isSuccess: false,
                message: 'Oops! Please verify your email address before logging in.',
                requiresEmailVerification: true,
            });
        }

        // CHECK ACCOUNT STATUS
        if (user.status !== 'ACTIVE') {
            return res.status(403).json({
                isSuccess: false,
                message: 'Sorry, your account is not currently active.',
            });
        }

        // CHECK PASSWORD AVAILABILITY
        if (!user.password) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Sorry, this account uses Google sign-in. Please continue with Google.',
            });
        }

        // VERIFY PASSWORD
        const isPasswordValid = await user.comparePassword(password);

        if (!isPasswordValid) {
            return res.status(401).json({
                isSuccess: false,
                message: 'Oops! Invalid email or password.',
            });
        }

        // UPDATE LAST LOGIN
        user.lastLoginAt = new Date();
        await user.save();

        // GENERATE JWT TOKEN
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '7d',
            }
        );

        // SET HTTP-ONLY COOKIE
        res.cookie('hageToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        // LOGIN SUCCESS
        return res.status(200).json({
            isSuccess: true,
            message: 'Welcome back! You have logged in successfully.',
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
                profile: user.profile,
            },
        });

    } catch (error) {
        console.error('User login error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while logging in. Please try again later.',
        });
    }
};




// 5. USER GOOGLE LOGIN
export const userGoogleLogin = async (req, res) => {
    try {
        const { credential } = req.body || {};

        // CHECK GOOGLE CREDENTIAL
        if (!credential || typeof credential !== 'string') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Google authentication credential is required.',
            });
        }

        // VERIFY GOOGLE ID TOKEN
        let ticket;
        try {
            ticket = await googleClient.verifyIdToken({
                idToken: credential,
                audience: process.env.GOOGLE_CLIENT_ID,
            });
        } catch (error) {
            console.error('Google token verification error:', error);

            const isGoogleServiceUnavailable =
                ['ECONNRESET', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNREFUSED']
                    .includes(error?.code) ||
                error?.response?.status === 429 ||
                error?.response?.status >= 500;

            return res.status(isGoogleServiceUnavailable ? 503 : 401).json({
                isSuccess: false,
                message: isGoogleServiceUnavailable
                    ? 'Google authentication is temporarily unavailable. Please try again later.'
                    : 'Oops! Google authentication failed. Please try again.',
            });
        }

        const payload = ticket.getPayload();

        // CHECK GOOGLE PAYLOAD
        if (!payload || !payload.sub || !payload.email) {
            return res.status(401).json({
                isSuccess: false,
                message: 'Oops! Unable to verify your Google account.',
            });
        }

        const normalizedEmail = normalizeEmail(payload.email);

        if (!isGmailAddress(normalizedEmail)) {
            return res.status(403).json({
                isSuccess: false,
                message: 'Oops! Google sign-in requires a Gmail address.',
            });
        }

        // CHECK GOOGLE EMAIL VERIFICATION
        if (!payload.email_verified) {
            return res.status(403).json({
                isSuccess: false,
                message: 'Oops! Your Google email address is not verified.',
            });
        }

        const googleId = payload.sub;
        // FIND EXISTING USER
        let user = await User.findOne({
            $or: [
                { googleId },
                { email: normalizedEmail },
            ],
            role: 'USER',
        });

        // EXISTING USER
        if (user) {

            // CHECK GOOGLE ACCOUNT LINK
            if (user.googleId && user.googleId !== googleId) {
                return res.status(409).json({
                    isSuccess: false,
                    message: 'Sorry, this email is linked to another Google account.',
                });
            }

            // PREVENT AUTOMATIC LOCAL ACCOUNT LINKING
            if (!user.googleId && user.authProvider === 'LOCAL') {
                return res.status(409).json({
                    isSuccess: false,
                    message: 'Sorry, this email already has a password-based account. Please log in using your email and password.',
                });
            }

            // CHECK ACCOUNT STATUS
            if (user.status !== 'ACTIVE') {
                return res.status(403).json({
                    isSuccess: false,
                    message: 'Sorry, your account is not currently active.',
                });
            }

            user.lastLoginAt = new Date();

            await user.save();

        } else {

            // CREATE NEW GOOGLE USER
            user = await User.create({
                firstName: payload.given_name || 'HAGE',
                lastName: payload.family_name || 'Student',
                email: normalizedEmail,
                googleId,
                authProvider: 'GOOGLE',
                role: 'USER',
                status: 'ACTIVE',
                isEmailVerified: true,

                profile: {
                    avatar: payload.picture || '',
                },
            });
        }

        // GENERATE JWT TOKEN
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role,
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '7d',
            }
        );

        // SET HTTP-ONLY COOKIE
        res.cookie('hageToken', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        // GOOGLE LOGIN SUCCESS
        return res.status(200).json({
            isSuccess: true,
            message: 'Welcome to HAGE! You have successfully logged in with Google.',

            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
                profile: user.profile,
            },
        });

    } catch (error) {
        console.error('Google login error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while signing in with Google. Please try again later.',
        });
    }
};




// 6. USER LOGOUT
export const userLogout = async (req, res) => {
    try {

        // CLEAR AUTHENTICATION COOKIE
        res.clearCookie('hageToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        });

        return res.status(200).json({
            isSuccess: true,
            message: 'You have successfully logged out of your HAGE account.',
        });

    } catch (error) {
        console.error('User logout error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while logging out. Please try again.',
        });
    }
};


// GET USER PROFILE
export const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select(
                'firstName lastName email phone role status isEmailVerified authProvider profile studentPreferences createdAt'
            );

        if (!user) {
            return res.status(404).json({
                isSuccess: false,
                message: 'Oops! User account was not found.',
            });
        }

        return res.status(200).json({
            isSuccess: true,
            message: 'User profile retrieved successfully.',
            user,
        });

    } catch (error) {
        console.error('Get user profile error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while retrieving your profile.',
        });
    }
};

// 8. USER FORGOT PASSWORD
export const userForgotPassword = async (req, res) => {
    try {
        const { email } = req.body || {};

        // CHECK REQUIRED FIELD
        if (!email) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Email address is required.',
            });
        }

        // VALIDATE EMAIL TYPE
        if (typeof email !== 'string') {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Invalid email address.',
            });
        }

        // NORMALIZE EMAIL
        const normalizedEmail = normalizeEmail(email);

        // VALIDATE EMAIL FORMAT
        if (!isGmailAddress(normalizedEmail)) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Please provide a valid Gmail address.',
            });
        }

        // FIND USER
        const user = await User.findOne({
            email: normalizedEmail,
            role: 'USER',
        });

        // GENERIC RESPONSE
        const responseMessage =
            'If an account exists with this email, a password reset code will be sent.';

        if (!user || user.status !== 'ACTIVE') {
            return res.status(200).json({
                isSuccess: true,
                message: responseMessage,
            });
        }

        // GENERATE 6-DIGIT RESET CODE
        const resetCode = generateVerificationCode();

        // HASH RESET CODE
        const resetCodeHash = hashVerificationCode(resetCode);

        // SAVE RESET CODE INFORMATION
        user.passwordResetCodeHash = resetCodeHash;

        user.passwordResetExpires = new Date(
            Date.now() + 10 * 60 * 1000
        );

        user.passwordResetAttempts = 0;
        user.passwordResetLastSentAt = new Date();

        await user.save();

        // SEND PASSWORD RESET EMAIL
        await transporter.sendMail({
            from: process.env.EMAIL_FROM,
            to: user.email,
            subject: 'HAGE - Password Reset Code',

            html: `
                <div style="font-family: Arial, sans-serif; padding: 25px;">
                    <h2>HAGE Password Reset</h2>

                    <p>Hello ${user.firstName},</p>

                    <p>
                        You requested to reset your HAGE account password.
                        Use the code below to continue.
                    </p>

                    <h1 style="letter-spacing: 8px;">
                        ${resetCode}
                    </h1>

                    <p>This code expires in 10 minutes.</p>

                    <p>
                        If you did not request this password reset,
                        please ignore this email.
                    </p>
                </div>
            `,
        });

        return res.status(200).json({
            isSuccess: true,
            message: responseMessage,
        });

    } catch (error) {
        console.error('User forgot password error:', error);

        return res.status(500).json({
            isSuccess: false,
            message: 'Oops! Something went wrong while processing your password reset request. Please try again later.',
        });
    }
};

// 9. USER VERIFY PASSWORD RESET CODE
// 9. USER VERIFY PASSWORD RESET CODE
export const userVerifyResetCode = async (req, res) => {
    try {
        const { email, code } = req.body || {};

        // 1. VALIDATE REQUIRED FIELDS
        if (!email || !code) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Email and reset code are required.",
            });
        }

        if (
            typeof email !== "string" ||
            typeof code !== "string"
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Invalid reset information.",
            });
        }

        // 2. NORMALIZE INPUT
        const normalizedEmail = normalizeEmail(email);
        const normalizedCode = code.trim();

        if (!isGmailAddress(normalizedEmail)) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Please provide a valid Gmail address.",
            });
        }

        if (!/^\d{6}$/.test(normalizedCode)) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! The reset code must contain exactly 6 digits.",
            });
        }

        // 3. FIND USER
        const user = await User.findOne({
            email: normalizedEmail,
            role: "USER",
        }).select(
            "+passwordResetCodeHash +passwordResetExpires +passwordResetAttempts"
        );

        if (!user || user.status !== "ACTIVE") {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Invalid email or reset code.",
            });
        }

        // 4. CHECK RESET CODE EXISTENCE
        if (
            !user.passwordResetCodeHash ||
            !user.passwordResetExpires
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! No active password reset code found. Please request a new one.",
            });
        }

        // 5. CHECK EXPIRATION
        if (user.passwordResetExpires.getTime() <= Date.now()) {
            user.passwordResetCodeHash = undefined;
            user.passwordResetExpires = undefined;
            user.passwordResetAttempts = 0;

            await user.save();

            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Your reset code has expired. Please request a new one.",
            });
        }

        // 6. CHECK MAXIMUM ATTEMPTS
        if (user.passwordResetAttempts >= 5) {
            return res.status(429).json({
                isSuccess: false,
                message: "Oops! You have exceeded the maximum verification attempts. Please request a new code.",
            });
        }

        // 7. VERIFY RESET CODE
        const submittedCodeHash = hashVerificationCode(normalizedCode);

        const storedHash = Buffer.from(
            user.passwordResetCodeHash,
            "hex"
        );

        const submittedHash = Buffer.from(
            submittedCodeHash,
            "hex"
        );

        const isCodeValid =
            storedHash.length === submittedHash.length &&
            crypto.timingSafeEqual(storedHash, submittedHash);

        // 8. HANDLE INVALID CODE
        if (!isCodeValid) {
            const updatedUser = await User.findOneAndUpdate(
                {
                    _id: user._id,
                    passwordResetCodeHash: user.passwordResetCodeHash,
                    passwordResetExpires: { $gt: new Date() },
                    passwordResetAttempts: { $lt: 5 },
                },
                {
                    $inc: { passwordResetAttempts: 1 },
                },
                { new: true }
            ).select("+passwordResetAttempts");

            if (!updatedUser) {
                return res.status(400).json({
                    isSuccess: false,
                    message: "Oops! Your reset code is no longer active. Please request a new one.",
                });
            }

            return res.status(400).json({
                isSuccess: false,
                message: "Oops! The password reset code you entered is incorrect.",
                remainingAttempts: Math.max(
                    0,
                    5 - updatedUser.passwordResetAttempts
                ),
            });
        }

        // 9. GENERATE SECURE RESET TOKEN
        const resetToken = crypto.randomBytes(32).toString("hex");

        const resetTokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // 10. SAVE TOKEN AND CONSUME RESET CODE
        const updatedUser = await User.findOneAndUpdate(
            {
                _id: user._id,
                role: "USER",
                status: "ACTIVE",
                passwordResetCodeHash: user.passwordResetCodeHash,
                passwordResetExpires: { $gt: new Date() },
                passwordResetAttempts: { $lt: 5 },
            },
            {
                $set: {
                    passwordResetTokenHash: resetTokenHash,
                    passwordResetTokenExpires: new Date(
                        Date.now() + 10 * 60 * 1000
                    ),
                    passwordResetAttempts: 0,
                },
                $unset: {
                    passwordResetCodeHash: 1,
                    passwordResetExpires: 1,
                },
            },
            { new: true }
        ).select("_id");

        if (!updatedUser) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! The reset code is no longer active. Please request a new one.",
            });
        }

        // 11. RETURN RESET TOKEN
        return res.status(200).json({
            isSuccess: true,
            message: "Your password reset code has been successfully verified.",
            isCodeVerified: true,
            resetToken,
        });

    } catch (error) {
        console.error("User reset code verification error:", error);

        return res.status(500).json({
            isSuccess: false,
            message: "Oops! Something went wrong while verifying your reset code. Please try again later.",
        });
    }
};


// 10. RESET USER PASSWORD
export const userResetPassword = async (req, res) => {
    try {
        const {
            email,
            resetToken,
            newPassword,
            confirmPassword,
        } = req.body || {};

        // 1. VALIDATE REQUIRED FIELDS
        if (!email || !resetToken || !newPassword || !confirmPassword) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Please provide all required fields.",
            });
        }

        if (
            typeof email !== 'string' ||
            typeof resetToken !== 'string' ||
            typeof newPassword !== 'string' ||
            typeof confirmPassword !== 'string'
        ) {
            return res.status(400).json({
                isSuccess: false,
                message: 'Oops! Invalid password reset information.',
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

        // 3. VALIDATE PASSWORD LENGTH
        if (newPassword.length < 8) {
            return res.status(400).json({
                isSuccess: false,
                message: "Sorry, your new password must contain at least 8 characters.",
            });
        }

        // 4. CHECK PASSWORD CONFIRMATION
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Your new password and confirmation do not match.",
            });
        }

        // 5. FIND USER AND SELECT RESET TOKEN FIELDS
        const user = await User.findOne({
            email: normalizedEmail,
            role: "USER",
            status: "ACTIVE",
        }).select("+passwordResetTokenHash +passwordResetTokenExpires");

        if (!user) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Invalid or expired password reset request.",
            });
        }

        // 6. CHECK RESET TOKEN EXISTENCE
        if (!user.passwordResetTokenHash || !user.passwordResetTokenExpires) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Invalid or expired password reset request.",
            });
        }

        // 7. CHECK TOKEN EXPIRATION
        if (user.passwordResetTokenExpires < new Date()) {
            return res.status(400).json({
                isSuccess: false,
                message: "Sorry, your password reset token has expired. Please request a new code.",
            });
        }

        // 8. HASH SUBMITTED RESET TOKEN
        const submittedTokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // 9. COMPARE RESET TOKEN HASHES
        const storedTokenBuffer = Buffer.from(user.passwordResetTokenHash, "hex");
        const submittedTokenBuffer = Buffer.from(submittedTokenHash, "hex");

        const isTokenValid =
            storedTokenBuffer.length === submittedTokenBuffer.length &&
            crypto.timingSafeEqual(storedTokenBuffer, submittedTokenBuffer);

        if (!isTokenValid) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! The password reset token is invalid.",
            });
        }

        // 10. UPDATE PASSWORD
        user.password = newPassword;
        user.passwordChangedAt = new Date();

        // 11. UPDATE AUTH PROVIDER
        if (user.authProvider === "GOOGLE") {
            user.authProvider = "BOTH";
        }

        // 12. CLEAR PASSWORD RESET DATA
        user.passwordResetCodeHash = undefined;
        user.passwordResetExpires = undefined;
        user.passwordResetAttempts = 0;
        user.passwordResetLastSentAt = undefined;
        user.passwordResetTokenHash = undefined;
        user.passwordResetTokenExpires = undefined;

        // 13. SAVE USER
        await user.save();

        // 14. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: "Your password has been reset successfully. Please log in with your new password.",
        });

    } catch (error) {
        console.error("User Reset Password Error:", error);

        return res.status(500).json({
            isSuccess: false,
            message: "Oops! Something went wrong while resetting your password.",
        });
    }
};



// 11. CHANGE USER PASSWORD
export const userChangePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;

        // 1. VALIDATE REQUIRED FIELDS
        if (!currentPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Please provide all required password fields.",
            });
        }

        // 2. VALIDATE NEW PASSWORD LENGTH
        if (newPassword.length < 8) {
            return res.status(400).json({
                isSuccess: false,
                message: "Sorry, your new password must contain at least 8 characters.",
            });
        }

        // 3. CHECK PASSWORD CONFIRMATION
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Your new password and confirmation do not match.",
            });
        }

        // 4. PREVENT REUSING CURRENT PASSWORD
        if (currentPassword === newPassword) {
            return res.status(400).json({
                isSuccess: false,
                message: "Sorry, your new password must be different from your current password.",
            });
        }

        // 5. FIND AUTHENTICATED USER
        const user = await User.findOne({
            _id: req.user.id,
            role: "USER",
        }).select("+password");

        if (!user) {
            return res.status(404).json({
                isSuccess: false,
                message: "Oops! User account could not be found.",
            });
        }

        // 6. CHECK ACCOUNT STATUS
        if (user.status !== "ACTIVE") {
            return res.status(403).json({
                isSuccess: false,
                message: "Sorry, your account is not active.",
            });
        }

        // 7. CHECK EXISTING PASSWORD
        if (!user.password) {
            return res.status(400).json({
                isSuccess: false,
                message: "Sorry, this account does not have a password yet. Please use the password reset process.",
            });
        }

        // 8. VERIFY CURRENT PASSWORD
        const isPasswordCorrect = await user.comparePassword(currentPassword);

        if (!isPasswordCorrect) {
            return res.status(400).json({
                isSuccess: false,
                message: "Oops! Your current password is incorrect.",
            });
        }

        // 9. UPDATE PASSWORD
        user.password = newPassword;
        user.passwordChangedAt = new Date();

        // 10. UPDATE AUTH PROVIDER
        if (user.authProvider === "GOOGLE") {
            user.authProvider = "BOTH";
        }

        // 11. CLEAR PASSWORD RESET DATA
        user.passwordResetCodeHash = undefined;
        user.passwordResetExpires = undefined;
        user.passwordResetAttempts = 0;
        user.passwordResetLastSentAt = undefined;
        user.passwordResetTokenHash = undefined;
        user.passwordResetTokenExpires = undefined;

        // 12. SAVE USER
        await user.save();

        // 13. SEND RESPONSE
        return res.status(200).json({
            isSuccess: true,
            message: "Your password has been changed successfully.",
        });

    } catch (error) {
        console.error("User Change Password Error:", error);

        return res.status(500).json({
            isSuccess: false,
            message: "Oops! Something went wrong while changing your password.",
        });
    }
};
