import { Router, RequestHandler } from 'express';
import invoiceController from '../controllers/invoiceController';
import { authenticateUser } from '../middleware/auth';

const router = Router();

router.use(authenticateUser as RequestHandler);

router.post('/', (invoiceController.createInvoiceFromJob as unknown) as RequestHandler);
router.post('/from-job/:jobId', (invoiceController.createInvoiceFromJob as unknown) as RequestHandler);
router.get('/', (invoiceController.getInvoices as unknown) as RequestHandler);
router.get('/:id', (invoiceController.getInvoiceById as unknown) as RequestHandler);
router.get('/:id/pdf', (invoiceController.generatePDF as unknown) as RequestHandler);
router.put('/:id', (invoiceController.updateInvoice as unknown) as RequestHandler);
router.post('/:id/mark-sent', (invoiceController.markAsSent as unknown) as RequestHandler);
router.post('/:id/email', (invoiceController.sendInvoiceEmail as unknown) as RequestHandler);
router.delete('/:id', (invoiceController.deleteInvoice as unknown) as RequestHandler);

export default router;
