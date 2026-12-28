import { send } from '../axiosInstance.js'
import { cleanParams, escapeSearch, paginationOf } from '../../helpers/params.js'

const BASE = '/api/admin/career-paths'

export const careerPathApi = {
  async list({ search, ...params } = {}) {
    const body = await send({ url: BASE, params: cleanParams({ ...params, search: escapeSearch(search) }) })
    return { items: body.data.careerPaths, pagination: paginationOf(body.pagination) }
  },
  async get(id) {
    const body = await send({ url: `${BASE}/${id}` })
    return body.data.careerPath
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
