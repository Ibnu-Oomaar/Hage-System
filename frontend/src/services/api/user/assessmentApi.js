import { AI_TIMEOUT, send } from '../axiosInstance.js'
import { cleanParams, paginationOf } from '../../helpers/params.js'

const BASE = '/api/user/assessment-results'

export const assessmentApi = {
  async availability() {
    const body = await send({ url: `${BASE}/availability` })
    return body.data.availability
  },
  async questions() {
    const body = await send({ url: `${BASE}/questions` })
    return body.data.assessmentQuestions
  },
  async list(params) {
    const body = await send({ url: BASE, params: cleanParams(params) })
    return { items: body.data.assessmentResults, pagination: paginationOf(body.pagination) }
  },
  async get(id) {
    const body = await send({ url: `${BASE}/${id}` })
    return body.data.assessmentResult
  },
  async create() {
    const body = await send({ method: 'post', url: BASE, data: {} })
    return body.data.assessmentResult
  },
  async saveAnswers(id, answers) {
    const body = await send({ method: 'patch', url: `${BASE}/${id}/answers`, data: { answers } })
    return body.data.assessmentResult
  },
  async complete(id) {
    const body = await send({ method: 'patch', url: `${BASE}/${id}/complete`, data: {}, timeout: AI_TIMEOUT })
    return body.data.assessmentResult
  },
  remove: (id) => send({ method: 'delete', url: `${BASE}/${id}` }),
}
