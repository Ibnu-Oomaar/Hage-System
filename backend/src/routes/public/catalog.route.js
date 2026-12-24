import { Router } from 'express'
import {
    getDepartment,
    getFaculty,
    getUniversity,
    listDepartments,
    listFaculties,
    listCareerAdvisors,
    listUniversities,
} from '../../controllers/public/catalog.controller.js'

const router = Router()

router.get('/universities', listUniversities)
router.get('/universities/:universityId', getUniversity)
router.get('/departments', listDepartments)
router.get('/departments/:departmentId', getDepartment)
router.get('/faculties', listFaculties)
router.get('/faculties/:facultyId', getFaculty)
router.get('/career-advisors', listCareerAdvisors)

export default router
