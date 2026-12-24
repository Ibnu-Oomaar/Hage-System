import { facultyCatalogApi } from '../../services/api/user/catalogApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const facultyCatalog = createResourceSlice('faculty', facultyCatalogApi)
export default facultyCatalog.reducer
