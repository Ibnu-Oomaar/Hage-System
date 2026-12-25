/*
 * The backend has no statistics endpoint. The dashboard reads the list
 * endpoints themselves: totals come from their pagination counts, and the
 * charts are worked out from the records.
 */
import { idOf } from '../../../utils/format.js'
import { advisorApi } from './advisorApi.js'
import { assessmentQuestionApi } from './assessmentQuestionApi.js'
import { careerPathApi } from './careerPathApi.js'
import { departmentApi } from './departmentApi.js'
import { facultyApi } from './facultyApi.js'
import { universityApi } from './universityApi.js'
import { userApi } from './userApi.js'

const PAGE = 100
const MAX_PAGES = 10

// Each resource keeps only the fields the dashboard shows.
const RESOURCES = {
  students: [userApi, (item) => ({
    _id: item._id,
    firstName: item.firstName,
    lastName: item.lastName,
    email: item.email,
    status: item.status,
    isEmailVerified: item.isEmailVerified,
    createdAt: item.createdAt,
  })],
  universities: [universityApi, (item) => ({
    _id: item._id,
    name: item.name,
    city: item.location?.city,
    status: item.status,
    createdAt: item.createdAt,
  })],
  departments: [departmentApi, (item) => ({
    _id: item._id,
    name: item.name,
    status: item.status,
    university: idOf(item.university),
    createdAt: item.createdAt,
  })],
  faculties: [facultyApi, (item) => ({
    _id: item._id,
    name: item.name,
    status: item.status,
    university: idOf(item.department?.university),
    universityName: item.department?.university?.name,
    createdAt: item.createdAt,
  })],
  careerPaths: [careerPathApi, (item) => ({ _id: item._id, name: item.title, status: item.status, createdAt: item.createdAt })],
  questions: [assessmentQuestionApi, (item) => ({ _id: item._id, name: item.question, status: item.status, createdAt: item.createdAt })],
  advisors: [advisorApi, (item) => ({ _id: item._id, name: item.fullName, status: item.status, createdAt: item.createdAt })],
}

/** Every record (newest first, up to PAGE * MAX_PAGES) and the exact counts. */
async function summaryOf([api, pick]) {
  const [first, active] = await Promise.all([
    api.list({ limit: PAGE, page: 1 }),
    api.list({ limit: 1, status: 'ACTIVE' }),
  ])
  const extra = Math.max(0, Math.min(first.pagination.totalPages, MAX_PAGES) - 1)
  const rest = await Promise.all(
    Array.from({ length: extra }, (_, index) => api.list({ limit: PAGE, page: index + 2 })),
  )
  return {
    total: first.pagination.total,
    active: active.pagination.total,
    items: [first, ...rest].flatMap((result) => result.items).map(pick),
  }
}

/** A resource that fails to load is null, so the rest of the dashboard still shows. */
export async function fetchDashboard() {
  const keys = Object.keys(RESOURCES)
  const results = await Promise.allSettled(keys.map((key) => summaryOf(RESOURCES[key])))

  if (results.every((result) => result.status === 'rejected')) throw results[0].reason

  return Object.fromEntries(
    keys.map((key, index) => [key, results[index].status === 'fulfilled' ? results[index].value : null]),
  )
}
