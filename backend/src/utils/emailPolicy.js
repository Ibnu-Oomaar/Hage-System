import crypto from 'crypto';

export const GMAIL_EMAIL_REGEX =
    /^[a-z0-9]+(?:\.[a-z0-9]+)*(?:\+[a-z0-9]+(?:\.[a-z0-9]+)*)?@gmail\.com$/i;
export const EMAIL_VERIFICATION_COOLDOWN_MS = 60 * 1000;

export const normalizeEmail = (email) => {
    return typeof email === 'string' ? email.trim().toLowerCase() : '';
};

export const isGmailAddress = (email) => {
    return typeof email === 'string' && GMAIL_EMAIL_REGEX.test(email.trim());
};

export const generateVerificationCode = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

export const hashVerificationCode = (code) => {
    return crypto
        .createHash('sha256')
        .update(code)
        .digest('hex');
};

export const matchesVerificationCode = (code, storedHash) => {
    if (
        typeof code !== 'string' ||
        typeof storedHash !== 'string' ||
        !/^[a-f0-9]{64}$/i.test(storedHash)
    ) {
        return false;
    }

    const storedHashBuffer = Buffer.from(storedHash, 'hex');
    const submittedHashBuffer = Buffer.from(
        hashVerificationCode(code),
        'hex'
    );

    return (
        storedHashBuffer.length === submittedHashBuffer.length &&
        crypto.timingSafeEqual(storedHashBuffer, submittedHashBuffer)
    );
};
