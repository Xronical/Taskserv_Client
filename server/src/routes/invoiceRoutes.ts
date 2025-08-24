import { Router, Request, Response, NextFunction } from 'express';
import { authenticateUser } from '../middleware/auth';
import invoiceController from '../controllers/invoiceController';
import invoiceTemplateController from '../controllers/invoiceTemplateController';

const router = Router();

// Helper to wrap async route handlers
const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Protect all routes with authentication
router.use(authenticateUser);

// Invoice routes
router.get('/invoices', asyncHandler(invoiceController.getInvoices));
router.get('/invoices/:id', asyncHandler(invoiceController.getInvoiceById));
router.post('/invoices/create-from-job', asyncHandler(invoiceController.createInvoiceFromJob));
router.put('/invoices/:id', asyncHandler(invoiceController.updateInvoice));
router.patch('/invoices/:id/status', asyncHandler(invoiceController.updateStatus));
router.post('/invoices/:id/mark-sent', asyncHandler(invoiceController.markAsSent));
router.post('/invoices/:id/email', asyncHandler(invoiceController.sendInvoiceEmail));
router.delete('/invoices/:id', asyncHandler(invoiceController.deleteInvoice));
router.get('/invoices/:id/pdf', asyncHandler(invoiceController.generatePDF));

// Template routes
router.get('/invoice-templates', asyncHandler(invoiceTemplateController.getTemplates));
router.get('/invoice-templates/default', asyncHandler(invoiceTemplateController.getDefaultTemplate));
router.get('/invoice-templates/:id', asyncHandler(invoiceTemplateController.getTemplateById));
router.post('/invoice-templates', asyncHandler(invoiceTemplateController.createTemplate));
router.put('/invoice-templates/:id', asyncHandler(invoiceTemplateController.updateTemplate));
router.delete('/invoice-templates/:id', asyncHandler(invoiceTemplateController.deleteTemplate));
router.post('/invoice-templates/:id/set-default', asyncHandler(invoiceTemplateController.setDefaultTemplate));

export default router;
