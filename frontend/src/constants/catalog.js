/*
 * Public catalog endpoints can be overridden with VITE_*_ENDPOINT variables.
 * The backend exposes read-only public routes for universities, departments and
 * faculties; other catalogs stay disabled until their own public endpoints exist.
 */
import { API_BASE_URL } from './env.js'

const read = (value) => (value ? value.trim().replace(/\/+$/, '') : null)
const publicEndpoint = (resource) => `${API_BASE_URL}/api/catalog/${resource}`

export const CATALOG_ENDPOINTS = {
  universities: read(import.meta.env.VITE_UNIVERSITIES_ENDPOINT) || publicEndpoint('universities'),
  departments: read(import.meta.env.VITE_DEPARTMENTS_ENDPOINT) || publicEndpoint('departments'),
  faculties: read(import.meta.env.VITE_FACULTIES_ENDPOINT) || publicEndpoint('faculties'),
  careerPaths: read(import.meta.env.VITE_CAREER_PATHS_ENDPOINT),
  careerAdvisors: read(import.meta.env.VITE_CAREER_ADVISORS_ENDPOINT) || publicEndpoint('career-advisors'),
  assessmentQuestions: read(import.meta.env.VITE_ASSESSMENT_QUESTIONS_ENDPOINT),
}

export const isCatalogEnabled = (key) => Boolean(CATALOG_ENDPOINTS[key])
