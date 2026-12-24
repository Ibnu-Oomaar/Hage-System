import { assessmentQuestionApi } from '../../services/api/admin/assessmentQuestionApi.js'
import { createResourceSlice } from '../shared/createResourceSlice.js'

export const adminQuestions = createResourceSlice('adminQuestions', assessmentQuestionApi)
export default adminQuestions.reducer
