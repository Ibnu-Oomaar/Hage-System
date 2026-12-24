/* Mirrors the backend's Gmail-only address policy (backend/src/utils/emailPolicy.js). */
const GMAIL = /^[a-z0-9]+(?:\.[a-z0-9]+)*(?:\+[a-z0-9]+(?:\.[a-z0-9]+)*)?@gmail\.com$/i

export const isGmail = (value) => GMAIL.test(String(value || '').trim())
export const gmailError = (value) => (isGmail(value) ? '' : 'HAGE accounts use Gmail addresses, for example name@gmail.com.')
export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim())
