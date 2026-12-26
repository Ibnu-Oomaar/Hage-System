import { send } from '../axiosInstance.js'
import { cleanParams, paginationOf } from '../../helpers/params.js'

const BASE = '/api/admin/assessment-questions'

export const assessmentQuestionApi = {
  async getSettings() {
    const body = await send({ url: `${BASE}/settings/current` })
    return body.data
  },
  async updateSettings(data) {
    const body = await send({ method: 'patch', url: `${BASE}/settings/current`, data })
    return body.data
  },
  async list(params) {
    const body = await send({ url: BASE, params: cleanParams(params) })
    return { items: body.data.assessmentQuestions, pagination: paginationOf(body.pagination) }
  },
  async get(id) {
    const body = await send({ url: `${BASE}/${id}` })
    return body.data.assessmentQuestion
  },
  create: (data) => send({ method: 'post', url: BASE, data }),
  update: (id, data) => send({ method: 'patch', url: `${BASE}/${id}`, data }),
  actions: {
    /* DELETE is a soft delete: the backend marks the question inactive. */
    remove: (id) => send({ method: 'delete', url: `${BASE}/${id}` }),
    deactivate: (id) => send({ method: 'patch', url: `${BASE}/${id}/deactivate`, data: {} }),
    activate: (id) => send({ method: 'patch', url: `${BASE}/${id}/activate`, data: {} }),
  },
}
