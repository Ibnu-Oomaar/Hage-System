import { departmentApi } from '../../services/api/admin/departmentApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const adminDepartments = createResourceSlice('adminDepartments', departmentApi)
export default adminDepartments.reducer
