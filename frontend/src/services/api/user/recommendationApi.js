import { AI_TIMEOUT, send } from '../axiosInstance.js'
import { cleanParams, paginationOf } from '../../helpers/params.js'

const BASE = '/api/user/ai-recommendations'

export const recommendationApi = {
  async createFromAssessment(assessmentResultId) {
    const body = await send({
      method: 'post',
      url: `${BASE}/from-assessment/${encodeURIComponent(assessmentResultId)}`,
      data: {},
      timeout: AI_TIMEOUT,
    })
    return body.data.recommendation
  },
  async list(params) {
    const body = await send({ url: BASE, params: cleanParams(params) })
    return { items: body.data.recommendations, pagination: paginationOf(body.pagination) }
  },
  async get(id) {
    const body = await send({ url: `${BASE}/${id}` })
    return body.data.recommendation
  },
  async setStatus(id, status) {
    const body = await send({ method: 'patch', url: `${BASE}/${id}/status`, data: { status } })
    return body.data.recommendation
  },
  async selectUniversity(id, facultyId) {
    const body = await send({ method: 'patch', url: `${BASE}/${id}/selection`, data: { facultyId } })
    return body.data.recommendation
  },
}
