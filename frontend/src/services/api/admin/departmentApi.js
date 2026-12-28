import { send } from '../axiosInstance.js'
import { cleanParams, escapeSearch, paginationOf } from '../../helpers/params.js'

const BASE = '/api/admin/departments'

export const departmentApi = {
  async list({ search, ...params } = {}) {
    const body = await send({ url: BASE, params: cleanParams({ ...params, search: escapeSearch(search) }) })
    const { currentPage, totalPages, totalDepartments } = body.data.pagination
    return {
      items: body.data.departments,
      pagination: paginationOf({ page: currentPage, totalPages, total: totalDepartments }),
    }
  },
  async get(id) {
    const body = await send({ url: `${BASE}/${id}` })
    return body.data
  },
  create: (data) => send({ method: 'post', url: BASE, data }),
  update: (id, data) => send({ method: 'patch', url: `${BASE}/${id}`, data }),
  actions: {
    deactivate: (id) => send({ method: 'patch', url: `${BASE}/${id}/deactivate`, data: {} }),
    suspend: (id) => send({ method: 'patch', url: `${BASE}/${id}/suspend`, data: {} }),
    activate: (id) => send({ method: 'patch', url: `${BASE}/${id}/activate`, data: {} }),
    remove: (id) => send({ method: 'delete', url: `${BASE}/${id}` }),
  },
}
