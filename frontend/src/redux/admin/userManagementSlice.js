import { userApi } from '../../services/api/admin/userApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const adminUsers = createResourceSlice('adminUsers', userApi)
export default adminUsers.reducer
