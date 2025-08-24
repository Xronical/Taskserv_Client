import { Request, Response } from 'express';
import { AuditLogService } from '../services/auditLog.service';
import { z } from 'zod';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: number;
    role: string;
    companyId: number;
  };
  companyId?: number;
}

const auditLogFiltersSchema = z.object({
  userId: z.string().transform(val => parseInt(val)).optional(),
  action: z.string().optional(),
  resourceType: z.string().optional(),
  dateFrom: z.string().transform(val => new Date(val)).optional(),
  dateTo: z.string().transform(val => new Date(val)).optional(),
  page: z.string().transform(val => parseInt(val)).default('1'),
  limit: z.string().transform(val => Math.min(parseInt(val), 100)).default('50') // Cap at 100
});

const resourceActivitySchema = z.object({
  resourceType: z.string(),
  resourceId: z.string().transform(val => parseInt(val)),
  limit: z.string().transform(val => Math.min(parseInt(val), 50)).default('20')
});

export class AuditLogController {
  /**
   * Get audit logs (Admin only)
   */
  static async getAuditLogs(req: AuthenticatedRequest, res: Response) {
    try {
      // Check if user is admin
      if (req.user?.role !== 'Admin') {
        return res.status(403).json({
          status: 'error',
          message: 'Access denied. Admin role required.'
        });
      }

      const companyId = req.user?.companyId || req.companyId;
      if (!companyId) {
        return res.status(400).json({
          status: 'error',
          message: 'Company ID is required'
        });
      }

      const filters = auditLogFiltersSchema.parse(req.query);
      const result = await AuditLogService.findMany(companyId, filters);

      res.json({
        status: 'success',
        data: result
      });
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid query parameters',
          errors: error.errors
        });
      }
      
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to fetch audit logs'
      });
    }
  }

  /**
   * Get audit log statistics (Admin only)
   */
  static async getAuditStats(req: AuthenticatedRequest, res: Response) {
    try {
      // Check if user is admin
      if (req.user?.role !== 'Admin') {
        return res.status(403).json({
          status: 'error',
          message: 'Access denied. Admin role required.'
        });
      }

      const companyId = req.user?.companyId || req.companyId;
      if (!companyId) {
        return res.status(400).json({
          status: 'error',
          message: 'Company ID is required'
        });
      }

      const days = req.query.days ? parseInt(req.query.days as string) : 30;
      if (isNaN(days) || days < 1 || days > 365) {
        return res.status(400).json({
          status: 'error',
          message: 'Days must be between 1 and 365'
        });
      }

      const stats = await AuditLogService.getStats(companyId, days);

      res.json({
        status: 'success',
        data: stats
      });
    } catch (error) {
      console.error('Error fetching audit stats:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to fetch audit statistics'
      });
    }
  }

  /**
   * Get resource activity (Admin only)
   */
  static async getResourceActivity(req: AuthenticatedRequest, res: Response) {
    try {
      // Check if user is admin
      if (req.user?.role !== 'Admin') {
        return res.status(403).json({
          status: 'error',
          message: 'Access denied. Admin role required.'
        });
      }

      const companyId = req.user?.companyId || req.companyId;
      if (!companyId) {
        return res.status(400).json({
          status: 'error',
          message: 'Company ID is required'
        });
      }

      const { resourceType, resourceId, limit } = resourceActivitySchema.parse(req.query);
      
      const activity = await AuditLogService.getResourceActivity(
        companyId,
        resourceType,
        resourceId,
        limit
      );

      res.json({
        status: 'success',
        data: {
          resourceType,
          resourceId,
          activity
        }
      });
    } catch (error) {
      console.error('Error fetching resource activity:', error);
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          status: 'error',
          message: 'Invalid query parameters',
          errors: error.errors
        });
      }
      
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to fetch resource activity'
      });
    }
  }

  /**
   * Cleanup old audit logs (Admin only)
   */
  static async cleanupAuditLogs(req: AuthenticatedRequest, res: Response) {
    try {
      // Check if user is admin
      if (req.user?.role !== 'Admin') {
        return res.status(403).json({
          status: 'error',
          message: 'Access denied. Admin role required.'
        });
      }

      const companyId = req.user?.companyId || req.companyId;
      if (!companyId) {
        return res.status(400).json({
          status: 'error',
          message: 'Company ID is required'
        });
      }

      const daysToKeep = req.body.daysToKeep ? parseInt(req.body.daysToKeep) : 365;
      if (isNaN(daysToKeep) || daysToKeep < 30 || daysToKeep > 2555) { // Min 30 days, max ~7 years
        return res.status(400).json({
          status: 'error',
          message: 'Days to keep must be between 30 and 2555'
        });
      }

      const result = await AuditLogService.cleanup(companyId, daysToKeep);

      res.json({
        status: 'success',
        message: `Cleaned up ${result.deletedCount} audit log entries older than ${daysToKeep} days`,
        data: result
      });
    } catch (error) {
      console.error('Error cleaning up audit logs:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to cleanup audit logs'
      });
    }
  }

  /**
   * Export audit logs (Admin only)
   */
  static async exportAuditLogs(req: AuthenticatedRequest, res: Response) {
    try {
      // Check if user is admin
      if (req.user?.role !== 'Admin') {
        return res.status(403).json({
          status: 'error',
          message: 'Access denied. Admin role required.'
        });
      }

      const companyId = req.user?.companyId || req.companyId;
      if (!companyId) {
        return res.status(400).json({
          status: 'error',
          message: 'Company ID is required'
        });
      }

      // Get all logs without pagination for export
      const filters = auditLogFiltersSchema.parse(req.query);
      const result = await AuditLogService.findMany(companyId, {
        ...filters,
        page: 1,
        limit: 10000 // Large limit for export
      });

      // Set CSV headers
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="audit_logs_${new Date().toISOString().split('T')[0]}.csv"`);

      // CSV header
      const csvHeader = 'Date,Action,User,Email,Resource Type,Resource ID,IP Address,Details\n';
      res.write(csvHeader);

      // CSV rows
      for (const log of result.logs) {
        const row = [
          log.createdAt.toISOString(),
          log.action,
          log.user?.name || 'System',
          log.user?.email || '',
          log.resourceType || '',
          log.resourceId || '',
          log.ipAddress || '',
          JSON.stringify(log.details || {}).replace(/"/g, '""') // Escape quotes for CSV
        ].join(',') + '\n';
        
        res.write(row);
      }

      res.end();
    } catch (error) {
      console.error('Error exporting audit logs:', error);
      
      if (!res.headersSent) {
        res.status(500).json({
          status: 'error',
          message: error instanceof Error ? error.message : 'Failed to export audit logs'
        });
      }
    }
  }
}
