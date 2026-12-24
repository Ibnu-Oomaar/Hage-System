import { universityCatalogApi } from '../../services/api/user/catalogApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const universityCatalog = createResourceSlice('university', universityCatalogApi)
export default universityCatalog.reducer
