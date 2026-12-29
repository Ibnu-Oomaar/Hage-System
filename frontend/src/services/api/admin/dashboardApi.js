import { send } from '../axiosInstance.js'

function dateAtStartOfMonth(date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1).toISOString()
}

export async function fetchDashboard() {
  const now = new Date()
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const body = await send({
    url: '/api/admin/dashboard',
    params: {
      timeZone,
      monthStart: dateAtStartOfMonth(now),
      since: dateAtStartOfMonth(now, -11),
    },
  })
  return body.data
}
