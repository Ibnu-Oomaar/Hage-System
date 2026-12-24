import { AI_TIMEOUT, send } from '../axiosInstance.js'

const BASE = '/api/user/ai/conversations'
const data = (promise) => promise.then((body) => body.data)

export const chatApi = {
  list: () => data(send({ url: BASE })),
  get: (id) => data(send({ url: `${BASE}/${id}` })),
  create: () => data(send({ method: 'post', url: BASE, data: {} })),
  sendMessage: (id, message) =>
    data(send({ method: 'post', url: `${BASE}/${id}/messages`, data: { message }, timeout: AI_TIMEOUT })),
  regenerate: (id) => data(send({ method: 'post', url: `${BASE}/${id}/regenerate`, data: {}, timeout: AI_TIMEOUT })),
  rename: (id, title) => data(send({ method: 'patch', url: `${BASE}/${id}/rename`, data: { title } })),
  clear: (id) => data(send({ method: 'delete', url: `${BASE}/${id}/clear` })),
  remove: (id) => send({ method: 'delete', url: `${BASE}/${id}` }),
}
