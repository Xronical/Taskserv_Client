import { Router, Request, Response, RequestHandler } from 'express';
import authRoutes from './auth.routes';
import clientRoutes from './client.routes';
import estimateRoutes from './estimate.routes';
import invoiceRoutes from './invoice.routes';
import invoiceTemplateRoutes from './invoiceTemplate.routes';
import jobRoutes from './job.routes';
import jobItemRoutes from './jobItem.routes';
import jobTypeRoutes from './jobType.routes';
import jobSourceRoutes from './jobSource.routes';
import leadRoutes from './lead.routes';
import companyRoutes from './company.routes';
import userRoutes from './user.routes';
import calendarRoutes from './calendar.routes';
import calendarSettingsRoutes from './calendarSettings.routes';
import debugRoutes from './debug.routes';
import pricebookRoutes from './pricebook.routes';
import notificationRoutes from './notification.routes';
import locationRoutes from './location.routes';
import taxRateRoutes from './taxRate.routes';
import paymentRoutes from './payment.routes';
import taxReportRoutes from './taxReport.routes';
import paymentReportRoutes from './paymentReport.routes';
import itemsServicesReportRoutes from './itemsServicesReport.routes';
import auditLogRoutes from './auditLog.routes';
import { prisma } from '../config/prisma';
import path from 'path';
import fs from 'fs';

const router = Router();

router.use('/auth', authRoutes);
router.use('/companies', companyRoutes);
router.use('/clients', clientRoutes);
router.use('/estimates', estimateRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/invoice-templates', invoiceTemplateRoutes);
router.use('/jobs', jobRoutes);
router.use('/job-types', jobTypeRoutes);
router.use('/job-sources', jobSourceRoutes);
router.use('/leads', leadRoutes);
router.use('/users', userRoutes);
router.use('/calendar', calendarRoutes);
router.use('/calendar-settings', calendarSettingsRoutes);
router.use('/debug', debugRoutes);
router.use('/pricebook', pricebookRoutes);
router.use('/notifications', notificationRoutes);
router.use('/tax-rates', taxRateRoutes);
router.use('/location', locationRoutes);
router.use('/payments', paymentRoutes);
router.use('/reports/tax', taxReportRoutes);
router.use('/reports/payment', paymentReportRoutes);
router.use('/reports/items-services', itemsServicesReportRoutes);
router.use('/audit', auditLogRoutes);
router.use('/', jobItemRoutes);

router.get('/health', (async (req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'connected' });
  } catch (e) {
    res.status(500).json({ status: 'error', db: 'disconnected', error: e instanceof Error ? e.message : e });
  }
}) as RequestHandler);

// Test endpoint to list all files in the uploads directory
router.get('/uploads-info', ((req: Request, res: Response) => {
  try {
    const uploadsDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadsDir)) {
      return res.status(404).json({ 
        status: 'error', 
        message: 'Uploads directory does not exist',
        path: uploadsDir
      }); 
    }
    
    const files = fs.readdirSync(uploadsDir).map(file => {
      const filePath = path.join(uploadsDir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        path: filePath,
        size: stats.size,
        isDirectory: stats.isDirectory(),
        created: stats.birthtime,
        url: `/uploads/${file}`
      };
    });
    
    res.json({ 
      status: 'ok', 
      uploadsPath: uploadsDir,
      files 
    });
  } catch (e) {
    res.status(500).json({ 
      status: 'error', 
      message: e instanceof Error ? e.message : String(e)
    });
  }
}) as RequestHandler);

export default router;