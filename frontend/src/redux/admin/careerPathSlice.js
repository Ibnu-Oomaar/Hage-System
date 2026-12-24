import { careerPathApi } from '../../services/api/admin/careerPathApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const adminCareerPaths = createResourceSlice('adminCareerPaths', careerPathApi)
export default adminCareerPaths.reducer
