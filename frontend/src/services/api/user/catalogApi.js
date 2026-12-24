/*
 * Read-only catalog requests. Universities, departments and faculties use the
 * public routes; other catalog endpoints remain opt-in until implemented.
 */
import { CATALOG_ENDPOINTS } from '../../../constants/catalog.js'
import { send } from '../axiosInstance.js'
import { cleanParams, escapeSearch, paginationOf } from '../../helpers/params.js'

function endpoint(key) {
  const url = CATALOG_ENDPOINTS[key]
  if (!url) throw new Error('This information is not available yet.')
  return url
}

export const universityCatalogApi = {
  async list(params) {
    const body = await send({ url: endpoint('universities'), params: cleanParams({ ...params, status: 'ACTIVE' }) })
    const { currentPage, totalPages, totalUniversities } = body.data.pagination
    return {
      items: body.data.universities,
      pagination: paginationOf({ page: currentPage, totalPages, total: totalUniversities }),
    }
  },
  async get(id) {
    const body = await send({ url: `${endpoint('universities')}/${id}` })
    return body.data.university
  },
}

export const departmentCatalogApi = {
  async list({ search, ...params } = {}) {
    const body = await send({
      url: endpoint('departments'),
      params: cleanParams({ ...params, search: escapeSearch(search), status: 'ACTIVE' }),
    })
    const { currentPage, totalPages, totalDepartments } = body.data.pagination
    return {
      items: body.data.departments,
      pagination: paginationOf({ page: currentPage, totalPages, total: totalDepartments }),
    }
  },
  async get(id) {
    const body = await send({ url: `${endpoint('departments')}/${id}` })
    return body.data
  },
}

export const facultyCatalogApi = {
  async list({ search, ...params } = {}) {
    const body = await send({
      url: endpoint('faculties'),
      params: cleanParams({ ...params, search: escapeSearch(search), status: 'ACTIVE' }),
    })
    const { currentPage, totalPages, totalFaculties } = body.data.pagination
    return {
      items: body.data.faculties,
      pagination: paginationOf({ page: currentPage, totalPages, total: totalFaculties }),
    }
  },
  async get(id) {
    const body = await send({ url: `${endpoint('faculties')}/${id}` })
    return body.data
  },
}

export const advisorCatalogApi = {
  async list(params) {
    const body = await send({ url: endpoint('careerAdvisors'), params: cleanParams({ ...params, status: 'ACTIVE' }) })
    return { items: body.data.advisors, pagination: paginationOf(body.pagination) }
  },
}

export async function fetchCareerPaths(facultyId) {
  const body = await send({
    url: endpoint('careerPaths'),
    params: { faculty: facultyId, status: 'ACTIVE', limit: 100 },
  })
  return body.data.careerPaths
}

export async function fetchAssessmentQuestions() {
  const body = await send({
    url: endpoint('assessmentQuestions'),
    params: { status: 'ACTIVE', limit: 100 },
  })
  return body.data.assessmentQuestions
}
