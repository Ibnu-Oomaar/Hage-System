import { API_BASE_URL } from '../../constants/env.js'

const fallbackByStatus = {
  400: 'Some of the details were not accepted. Check them and try again.',
  401: 'Please sign in to continue.',
  403: 'Your account does not have access to this.',
  404: 'That record could not be found.',
  409: 'That record already exists.',
  429: 'Too many attempts. Wait a moment and try again.',
}

/** Turns any request failure into a plain, serialisable object for Redux. */
export function toApiError(error) {
  const status = error?.response?.status
  if (status) {
    const details = error.response.data || {}
    return {
      ...details,
      status,
      message: details.message || fallbackByStatus[status] || 'HAGE had a server problem. Please try again.',
    }
  }
  if (error?.code === 'ECONNABORTED') {
    return { message: 'The request took too long. Please try again.' }
  }
  if (error?.request) {
    return {
      message: import.meta.env.DEV
        ? `Could not reach HAGE at ${API_BASE_URL}. Make sure the backend is running.`
        : 'Could not reach HAGE. Check your connection and try again.',
    }
  }
  return { message: error?.message || 'The request could not be completed.' }
}
