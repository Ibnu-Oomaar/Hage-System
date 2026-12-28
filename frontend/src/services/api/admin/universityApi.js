import { send } from '../axiosInstance.js'
import { cleanParams, paginationOf } from '../../helpers/params.js'

const BASE = '/api/admin/universities'

export const universityApi = {
  async list(params) {
    const body = await send({ url: BASE, params: cleanParams(params) })
    const { currentPage, totalPages, totalUniversities } = body.data.pagination
    return {
      items: body.data.universities,
      pagination: paginationOf({ page: currentPage, totalPages, total: totalUniversities }),
    }
  },
  async get(id) {
    const body = await send({ url: `${BASE}/${id}` })
    return body.data.university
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
