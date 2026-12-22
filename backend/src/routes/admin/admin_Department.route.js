
import { Router } from 'express';

import {
    createDepartment,
    getAllDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment,
    suspendDepartment,
    activateDepartment,
} from '../../controllers/admin/admin_Department.controller.js';

import adminAuthMiddleware from '../../middlewares/admin/admin_Auth.middleware.js';

const router = Router();

// ==========================================
// ADMIN DEPARTMENT MANAGEMENT ROUTES
// ==========================================

// PROTECT ALL ROUTES
router.use(adminAuthMiddleware);

// ==========================================
// 1. CREATE DEPARTMENT
// ==========================================
router.post('/', createDepartment);

// ==========================================
// 2. GET ALL DEPARTMENTS
// ==========================================
router.get('/', getAllDepartments);

// ==========================================
// 3. GET DEPARTMENT BY ID
// ==========================================
router.get('/:departmentId', getDepartmentById);

// ==========================================
// 4. UPDATE DEPARTMENT
// ==========================================
router.patch('/:departmentId', updateDepartment);

// ==========================================
// 5. DELETE (DEACTIVATE) DEPARTMENT
// ==========================================
router.delete('/:departmentId', deleteDepartment);

// ==========================================
// 6. SUSPEND DEPARTMENT
// ==========================================
router.patch('/:departmentId/suspend', suspendDepartment);

// ==========================================
// 7. ACTIVATE DEPARTMENT
// ==========================================
router.patch('/:departmentId/activate', activateDepartment);

export default router;
