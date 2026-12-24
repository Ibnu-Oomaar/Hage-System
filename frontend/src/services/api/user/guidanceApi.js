import { AI_TIMEOUT, send } from '../axiosInstance.js'

const post = (path, data) =>
  send({ method: 'post', url: `/api/user/ai${path}`, data, timeout: AI_TIMEOUT }).then((body) => body.data)

export const guidanceApi = {
  analyzeStudent: (profile) => post('/analyze-student', profile),
  recommendFaculties: (profile) => post('/recommend-faculties', profile),
  compareFaculties: (facultyIds) => post('/compare-faculties', { facultyIds }),
  compareDepartments: (departmentIds) => post('/compare-departments', { departmentIds }),
  compareUniversities: (universityIds) => post('/compare-universities', { universityIds }),
}
