
import { Router } from 'express';

import {
    generateFullSystemReport,
    generateModuleReport,
    generateCustomReport,
    getReportOverview,
    getAllReports,
    getReportById,
    downloadReport,
    deleteReport,
} from '../../controllers/admin/admin_Report.controller.js';

import adminAuthMiddleware from '../../middlewares/admin/admin_Auth.middleware.js';

const router = Router();

// ==========================================
// ADMIN REPORT MANAGEMENT ROUTES
// ALL ROUTES REQUIRE ADMIN AUTHENTICATION
// ==========================================

router.use(adminAuthMiddleware);

// Report Overview
router.get('/overview', getReportOverview);

// Generate Reports
router.post('/generate/full-system', generateFullSystemReport);
router.post('/generate/module', generateModuleReport);
router.post('/generate/custom', generateCustomReport);

// Report History
router.get('/', getAllReports);

// Download Report
router.get('/:reportId/download', downloadReport);

// Get Report Details
router.get('/:reportId', getReportById);

// Delete Report
router.delete('/:reportId', deleteReport);

export default router;
