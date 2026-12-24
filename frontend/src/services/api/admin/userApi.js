import { send } from '../axiosInstance.js'
import { cleanParams, paginationOf } from '../../helpers/params.js'

const BASE = '/api/admin/users'

export const userApi = {
  async list(params) {
    const body = await send({ url: BASE, params: cleanParams(params) })
    const { currentPage, totalPages, totalUsers } = body.data.pagination
    return {
      items: body.data.users,
      pagination: paginationOf({ page: currentPage, totalPages, total: totalUsers }),
    }
  },
  async get(id) {
    const body = await send({ url: `${BASE}/${id}` })
    return body.data.user
  },
  update: (id, data) => send({ method: 'patch', url: `${BASE}/${id}`, data }),
  actions: {
    suspend: (id, data) => send({ method: 'patch', url: `${BASE}/${id}/suspend`, data }),
    activate: (id) => send({ method: 'patch', url: `${BASE}/${id}/activate`, data: {} }),
    remove: (id) => send({ method: 'delete', url: `${BASE}/${id}` }),
  },
}
