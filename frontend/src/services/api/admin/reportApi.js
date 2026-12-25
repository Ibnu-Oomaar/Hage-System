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
    const response = await api.get(`${BASE}/${id}/download`, {
      responseType: 'blob',
      timeout: REPORT_TIMEOUT,
    })
    return response.data
  },
  remove: (id) => send({ method: 'delete', url: `${BASE}/${id}` }),
}
