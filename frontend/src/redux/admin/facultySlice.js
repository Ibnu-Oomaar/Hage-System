import { facultyApi } from '../../services/api/admin/facultyApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const adminFaculties = createResourceSlice('adminFaculties', facultyApi)
export default adminFaculties.reducer
