import { advisorCatalogApi } from '../../services/api/user/catalogApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const advisorCatalog = createResourceSlice('advisor', advisorCatalogApi)
export default advisorCatalog.reducer
