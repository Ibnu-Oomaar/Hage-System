import { send } from '../axiosInstance.js'
import { cleanParams, escapeSearch, paginationOf } from '../../helpers/params.js'

const BASE = '/api/admin/faculties'

export const facultyApi = {
  async list({ search, ...params } = {}) {
    const body = await send({ url: BASE, params: cleanParams({ ...params, search: escapeSearch(search) }) })
    const { currentPage, totalPages, totalFaculties } = body.data.pagination
    return {
      items: body.data.faculties,
      pagination: paginationOf({ page: currentPage, totalPages, total: totalFaculties }),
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
    suspend: (id, data) => send({ method: 'patch', url: `${BASE}/${id}/suspend`, data }),
    activate: (id) => send({ method: 'patch', url: `${BASE}/${id}/activate`, data: {} }),
    remove: (id) => send({ method: 'delete', url: `${BASE}/${id}` }),
  },
}
