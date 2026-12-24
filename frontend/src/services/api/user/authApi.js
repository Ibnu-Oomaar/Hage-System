import { send } from '../axiosInstance.js'

const BASE = '/api/user/auth'
const post = (path) => (data, { signal } = {}) => send({ method: 'post', url: `${BASE}${path}`, data, signal })

export const userAuthApi = {
  register: post('/register'),
  verifyEmail: post('/verify-email'),
  resendVerification: post('/resend-verification-code'),
  login: post('/login'),
  googleLogin: post('/google-login'),
  logout: post('/logout'),
  forgotPassword: post('/forgot-password'),
  verifyResetCode: post('/verify-reset-code'),
  resetPassword: post('/reset-password'),
  profile: ({ signal } = {}) => send({ url: `${BASE}/profile`, signal }),
  changePassword: (data) => send({ method: 'patch', url: `${BASE}/change-password`, data }),
}
