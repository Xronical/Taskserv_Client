import { Router, RequestHandler } from 'express';
import invoiceController from '../controllers/invoiceController';
import { authenticateUser } from '../middleware/auth';
import { auditLog } from '../middleware/auditLog';

const router = Router();

router.use(authenticateUser as RequestHandler);

router.post('/', auditLog('INVOICE_CREATED', 'Invoice'), (invoiceController.createInvoiceFromJob as unknown) as RequestHandler);
router.post('/from-job/:jobId', auditLog('INVOICE_CREATED_FROM_JOB', 'Invoice'), (invoiceController.createInvoiceFromJob as unknown) as RequestHandler);
router.get('/', (invoiceController.getInvoices as unknown) as RequestHandler);
router.get('/:id', (invoiceController.getInvoiceById as unknown) as RequestHandler);
router.get('/:id/pdf', auditLog('INVOICE_PDF_GENERATED', 'Invoice'), (invoiceController.generatePDF as unknown) as RequestHandler);
router.put('/:id', auditLog('INVOICE_UPDATED', 'Invoice'), (invoiceController.updateInvoice as unknown) as RequestHandler);
router.post('/:id/mark-sent', auditLog('INVOICE_MARKED_SENT', 'Invoice'), (invoiceController.markAsSent as unknown) as RequestHandler);
router.post('/:id/email', auditLog('INVOICE_EMAILED', 'Invoice'), (invoiceController.sendInvoiceEmail as unknown) as RequestHandler);
router.delete('/:id', auditLog('INVOICE_DELETED', 'Invoice'), (invoiceController.deleteInvoice as unknown) as RequestHandler);

export default router;
