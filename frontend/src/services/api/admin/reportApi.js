import { api, send } from '../axiosInstance.js'
import { cleanParams, paginationOf } from '../../helpers/params.js'

const BASE = '/api/admin/reports'
const REPORT_TIMEOUT = 180_000

export const reportApi = {
  async overview() {
    const body = await send({ url: `${BASE}/overview` })
    return body.data
  },
  async list(params) {
    const body = await send({
      url: BASE,
      params: cleanParams(params),
    })
    return {
      items: body.data.reports,
      pagination: paginationOf(body.pagination),
    }
  },
  async summary() {
    const reportTypes = ['FULL_SYSTEM', 'MODULE', 'CUSTOM']
    const [overview, ...results] = await Promise.all([
      reportApi.overview(),
      ...reportTypes.map((reportType) => reportApi.list({ page: 1, limit: 1, reportType })),
      reportApi.list({ page: 1, limit: 5 }),
    ])
    const recent = results.pop()
    return {
      overview,
      counts: Object.fromEntries(reportTypes.map((type, index) => [type, results[index].pagination.total])),
      recent: recent.items,
    }
  },
  async get(id) {
    const body = await send({ url: `${BASE}/${id}` })
    return body.data.report
  },
  async generateFull(data) {
    const body = await send({
      method: 'post',
      url: `${BASE}/generate/full-system`,
      data,
      timeout: REPORT_TIMEOUT,
    })
    return body.data
  },
  async generateModule(data) {
    const body = await send({
      method: 'post',
      url: `${BASE}/generate/module`,
      data,
      timeout: REPORT_TIMEOUT,
    })
    return body.data
  },
  async generateCustom(data) {
    const body = await send({
      method: 'post',
      url: `${BASE}/generate/custom`,
      data,
      timeout: REPORT_TIMEOUT,
    })
    return body.data
  },
  async download(id) {
    try {
      const response = await api.get(`${BASE}/${id}/download`, {
        responseType: 'blob',
        timeout: REPORT_TIMEOUT,
      })
      const disposition = response.headers['content-disposition'] || ''
      const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
      const quotedName = disposition.match(/filename="?([^";]+)"?/i)?.[1]
      let fileName = encodedName || quotedName || null
      if (encodedName) {
        try {
          fileName = decodeURIComponent(encodedName)
        } catch {
          fileName = encodedName
        }
      }
      return {
        blob: response.data,
        fileName,
        mimeType: response.headers['content-type'] || response.data.type,
      }
    } catch (error) {
      if (error.response?.data instanceof Blob) {
        try {
          const body = JSON.parse(await error.response.data.text())
          error.response.data = body
          if (body.message) error.message = body.message
        } catch {
          // Keep Axios's original error when the response is not JSON.
        }
      }
      throw error
    }
  },
  remove: (id) => send({ method: 'delete', url: `${BASE}/${id}` }),
}
