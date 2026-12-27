import { AI_TIMEOUT, send } from '../axiosInstance.js'
import { cleanParams, paginationOf } from '../../helpers/params.js'

const BASE = '/api/user/assessment-results'

export const assessmentApi = {
  async list(params) {
    const body = await send({ url: BASE, params: cleanParams(params) })
    return { items: body.data.assessmentResults, pagination: paginationOf(body.pagination) }
  },
  async get(slug, resultSlug) {
    const attemptPath = resultSlug ? `/${encodeURIComponent(resultSlug)}` : ''
    const slugUrl = `${BASE}/by-assessment/${encodeURIComponent(slug)}${attemptPath}`
    try {
      const body = await send({ url: slugUrl })
      return body.data
    } catch (slugError) {
      // Resolve older ObjectId URLs during the transition. A valid 24 character
      // assessment slug still wins because this fallback happens only on 404.
      if (!/^[a-f\d]{24}$/i.test(slug || '') || slugError?.response?.status !== 404) throw slugError
      const body = await send({ url: `${BASE}/${slug}` })
      const assessmentResult = body.data.assessmentResult
      return { assessmentResult, assessment: body.data.assessment || null }
    }
  },
  async create() {
    const body = await send({ method: 'post', url: BASE, data: {} })
    return {
      assessmentResult: body.data.assessmentResult,
      assessmentSlug: body.data.assessmentSlug,
    }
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
