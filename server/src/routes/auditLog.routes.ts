import { Router } from 'express';
import { AuditLogController } from '../controllers/auditLog.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateUser);

// Admin-only routes for audit logs
router.get('/logs', AuditLogController.getAuditLogs);
router.get('/stats', AuditLogController.getAuditStats);
router.get('/resource-activity', AuditLogController.getResourceActivity);
router.get('/export', AuditLogController.exportAuditLogs);
router.post('/cleanup', AuditLogController.cleanupAuditLogs);

export default router;
