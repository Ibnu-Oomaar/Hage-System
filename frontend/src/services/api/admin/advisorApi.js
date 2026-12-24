import { send } from '../axiosInstance.js'
import { cleanParams, paginationOf } from '../../helpers/params.js'

const BASE = '/api/admin/career-advisors'

export const advisorApi = {
  async list(params) {
    const body = await send({ url: BASE, params: cleanParams(params) })
    return { items: body.data.advisors, pagination: paginationOf(body.pagination) }
  },
  async get(id) {
    const body = await send({ url: `${BASE}/${id}` })
    return body.data.advisor
  },
  create: (data) => send({ method: 'post', url: BASE, data }),
  update: (id, data) => send({ method: 'patch', url: `${BASE}/${id}`, data }),
  actions: {
    deactivate: (id) => send({ method: 'patch', url: `${BASE}/${id}/deactivate`, data: {} }),
    suspend: (id, data) => send({ method: 'patch', url: `${BASE}/${id}/suspend`, data }),
    activate: (id) => send({ method: 'patch', url: `${BASE}/${id}/activate`, data: {} }),
  },
}
