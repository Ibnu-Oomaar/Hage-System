import { universityApi } from '../../services/api/admin/universityApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const adminUniversities = createResourceSlice('adminUniversities', universityApi)
export default adminUniversities.reducer
