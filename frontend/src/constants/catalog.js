/*
 * Read-only catalog endpoints for visitors and students.
 *
 * These optional catalog routes are not served to students by the current backend.
 * Assessment questions use the authenticated /api/user/assessment-results/questions
 * route directly instead of this catalog configuration.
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
}

export const isCatalogEnabled = (key) => Boolean(CATALOG_ENDPOINTS[key])
