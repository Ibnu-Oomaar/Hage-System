/*
 * Read-only catalog endpoints for visitors and students.
 *
 * The backend currently has NO such routes: universities, departments, faculties,
 * career paths, advisors and assessment questions are only served under
 * /api/admin/* to signed-in administrators. Each value below is therefore null,
 * and the related screens show an "unavailable" state instead of calling anything.
 *
 * When the backend adds a route, set the matching variable in frontend/.env.
 * Each route is expected to answer in the same shape as its admin counterpart.
 */
const read = (value) => (value ? value.trim().replace(/\/+$/, '') : null)

export const CATALOG_ENDPOINTS = {
  universities: read(import.meta.env.VITE_UNIVERSITIES_ENDPOINT),
  departments: read(import.meta.env.VITE_DEPARTMENTS_ENDPOINT),
  faculties: read(import.meta.env.VITE_FACULTIES_ENDPOINT),
  careerPaths: read(import.meta.env.VITE_CAREER_PATHS_ENDPOINT),
  careerAdvisors: read(import.meta.env.VITE_CAREER_ADVISORS_ENDPOINT),
  assessmentQuestions: read(import.meta.env.VITE_ASSESSMENT_QUESTIONS_ENDPOINT),
}

export const isCatalogEnabled = (key) => Boolean(CATALOG_ENDPOINTS[key])
