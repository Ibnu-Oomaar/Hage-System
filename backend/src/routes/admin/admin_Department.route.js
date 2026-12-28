import {Router} from 'express';

import {
    activateDepartment,
    createDepartment,
    deactivateDepartment,
    deleteDepartment,
    getAllDepartments,
    getDepartmentById,
    suspendDepartment,
    updateDepartment,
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
// 5. DELETE DEPARTMENT
// ==========================================
router.delete('/:departmentId', deleteDepartment);

// 6. DEACTIVATE DEPARTMENT
router.patch('/:departmentId/deactivate', deactivateDepartment);

// 7. SUSPEND DEPARTMENT
router.patch('/:departmentId/suspend', suspendDepartment);

// 8. ACTIVATE DEPARTMENT
router.patch('/:departmentId/activate', activateDepartment);

export default router;
