import { Router, RequestHandler } from 'express';
import { InvoiceTemplateController } from '../controllers/invoiceTemplate.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

router.use(authenticateUser as RequestHandler);

router.get('/', InvoiceTemplateController.getAll as RequestHandler);
router.get('/default', InvoiceTemplateController.getDefault as RequestHandler);
router.get('/:id', InvoiceTemplateController.getById as RequestHandler);
router.post('/', InvoiceTemplateController.create as RequestHandler);
router.put('/:id', InvoiceTemplateController.update as RequestHandler);
router.delete('/:id', InvoiceTemplateController.delete as RequestHandler);
router.post('/:id/set-default', InvoiceTemplateController.setDefault as RequestHandler);

export default router;
