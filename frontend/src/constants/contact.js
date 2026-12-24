/*
 * How visitors reach the people behind HAGE. The backend stores no such details,
 * so they are set in frontend/.env and left out of the page while empty.
 */
const read = (value) => value?.trim() || null

export const CONTACT = {
  email: read(import.meta.env.VITE_CONTACT_EMAIL),
  phone: read(import.meta.env.VITE_CONTACT_PHONE),
  location: read(import.meta.env.VITE_CONTACT_LOCATION),
}

export const hasContactDetails = Object.values(CONTACT).some(Boolean)
