import { advisorApi } from '../../services/api/admin/advisorApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const adminAdvisors = createResourceSlice('adminAdvisors', advisorApi)
export default adminAdvisors.reducer
