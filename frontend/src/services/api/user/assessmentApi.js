import { AI_TIMEOUT, send } from '../axiosInstance.js'
import { cleanParams, paginationOf } from '../../helpers/params.js'

const BASE = '/api/user/assessment-results'
const isObjectId = (value) => /^[a-f\d]{24}$/i.test(value || '')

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
      // Older assessment history links used the attempt's MongoDB ID in the
      // second URL segment. Resolve that only through the authenticated,
      // student-owned result endpoint and verify it belongs to this assessment.
      if (slugError?.response?.status === 404 && resultSlug && isObjectId(resultSlug) && !isObjectId(slug)) {
        try {
          const body = await send({ url: `${BASE}/${encodeURIComponent(resultSlug)}` })
          const result = body.data.assessmentResult
          const resolvedAssessmentSlug = result?.assessmentSlug || body.data.assessment?.slug
          if (result && resolvedAssessmentSlug === slug) return body.data
        } catch (idError) {
          if (idError?.response?.status !== 404) throw idError
        }
      }

      // Resolve older ObjectId URLs during the transition. A valid 24 character
      // assessment slug still wins because this fallback happens only on 404.
      if (!isObjectId(slug) || slugError?.response?.status !== 404) throw slugError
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
  async reanalyze(id) {
    const body = await send({ method: 'post', url: `${BASE}/${id}/reanalyze`, data: {}, timeout: AI_TIMEOUT })
    return body.data.assessmentResult
  },
  remove: (id) => send({ method: 'delete', url: `${BASE}/${id}` }),
}
