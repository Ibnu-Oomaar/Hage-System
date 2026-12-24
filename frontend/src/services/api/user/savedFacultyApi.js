import { send } from '../axiosInstance.js'
import { paginationOf } from '../../helpers/params.js'

const BASE = '/api/user/saved-faculties'

export const savedFacultyApi = {
  async list(params) {
    const body = await send({ url: BASE, params })
    return { items: body.data.savedFaculties, pagination: paginationOf(body.pagination) }
  },
  async get(facultyId) {
    const body = await send({ url: `${BASE}/${facultyId}` })
    return body.data.savedFaculty
  },
  save: (facultyId) => send({ method: 'post', url: `${BASE}/${facultyId}` }),
  remove: (facultyId) => send({ method: 'delete', url: `${BASE}/${facultyId}` }),
}
