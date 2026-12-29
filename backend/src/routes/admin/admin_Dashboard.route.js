import { Router } from 'express';
import adminAuthMiddleware from '../../middlewares/admin/admin_Auth.middleware.js';
import { getAdminDashboard } from '../../controllers/admin/admin_Dashboard.controller.js';

const router = Router();
router.get('/', adminAuthMiddleware, getAdminDashboard);

export default router;
