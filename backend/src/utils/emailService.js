import 'dotenv/config';
import nodemailer from 'nodemailer';
import User from '../schema/user.schema.js';
import {
    EMAIL_VERIFICATION_COOLDOWN_MS,
    generateVerificationCode,
    hashVerificationCode,
    isGmailAddress,
    normalizeEmail,
} from './emailPolicy.js';

const emailHost = process.env.EMAIL_HOST?.trim();
const emailPort = Number(process.env.EMAIL_PORT);
const emailUser = process.env.EMAIL_USER?.trim();
const emailPassword = process.env.EMAIL_PASSWORD?.replace(/\s/g, '');
const emailFrom = process.env.EMAIL_FROM?.trim();
const emailFromAddress = emailFrom?.match(/<([^<>]+)>/)?.[1] || emailFrom;

if (
    emailHost !== 'smtp.gmail.com' ||
    emailPort !== 465 ||
    !isGmailAddress(emailUser) ||
    !emailPassword?.trim() ||
    !emailFrom ||
    !isGmailAddress(emailFromAddress) ||
    normalizeEmail(emailFromAddress) !== normalizeEmail(emailUser)
) {
    throw new Error(
        'Gmail SMTP configuration is missing or invalid. Configure EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASSWORD, and EMAIL_FROM.'
    );
}

const transporter = nodemailer.createTransport({
    host: emailHost,
    port: emailPort,
    secure: true,
    auth: {
        user: emailUser,
        pass: emailPassword,
    },
});

const clearPendingVerificationCode = async (accountId, role, codeHash) => {
    await User.updateOne(
        {
            _id: accountId,
            role,
            emailVerificationCodeHash: codeHash,
            emailVerificationDeliveryPending: true,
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
};

export const sendVerificationCode = async (
    account,
    { enforceCooldown = true } = {}
) => {
    const verificationCode = generateVerificationCode();
    const codeHash = hashVerificationCode(verificationCode);
    const expiresAt = new Date(Date.now() + 120 * 1000);
    const sentAt = new Date(expiresAt.getTime() - 120 * 1000);
    const role = account.role;

    const filter = {
        _id: account._id,
        role,
        status: 'ACTIVE',
        isEmailVerified: false,
    };

    if (enforceCooldown) {
        const cooldownCutoff = new Date(
            sentAt.getTime() - EMAIL_VERIFICATION_COOLDOWN_MS
        );

        filter.$or = [
            { emailVerificationLastSentAt: { $exists: false } },
            { emailVerificationLastSentAt: null },
            { emailVerificationLastSentAt: { $lte: cooldownCutoff } },
        ];
    }

    const verificationAccount = await User.findOneAndUpdate(
        filter,
        {
            $set: {
                emailVerificationCodeHash: codeHash,
                emailVerificationExpires: expiresAt,
                emailVerificationAttempts: 0,
                emailVerificationLastSentAt: sentAt,
                emailVerificationDeliveryPending: true,
            },
        },
        { new: true, runValidators: true }
    ).select('email firstName role');

    if (!verificationAccount) {
        return false;
    }

    const isAdmin = verificationAccount.role === 'ADMIN';
    const formattedExpiry = new Intl.DateTimeFormat('en-GB', {
        dateStyle: 'medium',
        timeStyle: 'medium',
        timeZone: 'Africa/Mogadishu',
    }).format(expiresAt);
    const subject = isAdmin
        ? 'HAGE - Admin Email Verification'
        : 'HAGE - Email Verification Code';
    const heading = isAdmin
        ? 'HAGE Admin Email Verification'
        : 'Welcome to HAGE!';
    const verificationMessage = isAdmin
        ? 'Use the verification code below to verify your HAGE Admin account.'
        : 'Use the verification code below to verify your HAGE account.';
    const signature = isAdmin ? '<p>HAGE Security Team</p>' : '';

    try {
        await transporter.sendMail({
            from: emailFrom,
            to: verificationAccount.email,
            subject,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 25px;">
                    <h2>${heading}</h2>
                    <p>Hello ${verificationAccount.firstName},</p>
                    <p>${verificationMessage}</p>
                    <h1 style="letter-spacing: 8px;">${verificationCode}</h1>
                    <p>This code expires in 2 minutes, at ${formattedExpiry} Somaliland time.</p>
                    <p>If you did not request this code, please ignore this email.</p>
                    ${signature}
                </div>
            `,
        });

        const finalizedVerification = await User.findOneAndUpdate(
            {
                _id: verificationAccount._id,
                role,
                emailVerificationCodeHash: codeHash,
                emailVerificationDeliveryPending: true,
            },
            {
                $set: {
                    emailVerificationDeliveryPending: false,
                },
            },
            { new: true }
        ).select('_id');

        if (!finalizedVerification) {
            throw new Error('Verification delivery state could not be finalized.');
        }
    } catch (error) {
        try {
            await clearPendingVerificationCode(
                verificationAccount._id,
                role,
                codeHash
            );
        } catch (cleanupError) {
            console.error(
                'Failed to clear pending email verification code:',
                cleanupError
            );
        }

        throw error;
    }

    return true;
};

export default transporter;
