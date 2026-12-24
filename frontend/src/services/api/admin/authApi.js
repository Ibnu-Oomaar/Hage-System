import { send } from '../axiosInstance.js'

const BASE = '/api/admin/auth'
const post = (path) => (data, { signal } = {}) => send({ method: 'post', url: `${BASE}${path}`, data, signal })

export const adminAuthApi = {
  login: post('/login'),
  logout: post('/logout'),
  forgotPassword: post('/forgot-password'),
  resetPassword: post('/reset-password'),
  verifyEmail: post('/verify-email'),
  resendVerification: post('/resend-verification'),
  profile: ({ signal } = {}) => send({ url: `${BASE}/profile`, signal }),
  changePassword: (data) => send({ method: 'patch', url: `${BASE}/change-password`, data }),
}
