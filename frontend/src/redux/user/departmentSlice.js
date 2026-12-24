import { departmentCatalogApi } from '../../services/api/user/catalogApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const departmentCatalog = createResourceSlice('department', departmentCatalogApi)
export default departmentCatalog.reducer
