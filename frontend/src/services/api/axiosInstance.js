import axios from 'axios'
import { API_BASE_URL } from '../../constants/env.js'

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 30_000,
})

/* Endpoints that wait on the AI model can take far longer than ordinary requests. */
export const AI_TIMEOUT = 120_000

/* A 401 from these means "wrong details", not "your session ended". */
const PUBLIC_AUTH = /\/auth\/(login|register|google-login|verify-email|resend-verification|resend-verification-code|forgot-password|verify-reset-code|reset-password)$/

export function registerSessionHandlers({ onUserExpired, onAdminExpired }) {
  return api.interceptors.response.use(undefined, (error) => {
    const url = error.config?.url || ''
    if (error.response?.status === 401 && !PUBLIC_AUTH.test(url)) {
      if (url.startsWith('/api/admin/')) onAdminExpired()
      else if (url.startsWith('/api/user/')) onUserExpired()
    }
    return Promise.reject(error)
  })
}

/** Unwraps the response body and treats `isSuccess: false` as a failure. */
export async function send(config) {
  const response = await api.request(config)
  const body = response.data
  if (body?.isSuccess === false) {
    const error = new Error(body.message)
    error.response = response
    throw error
  }
  return body
}
