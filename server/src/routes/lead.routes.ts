import { Router, RequestHandler } from 'express';
import { LeadController } from '../controllers/lead.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

router.use(authenticateUser as RequestHandler);

router.post('/', LeadController.create as RequestHandler);
router.get('/', LeadController.findAll as RequestHandler);
router.get('/:id', LeadController.findById as RequestHandler);
router.put('/:id', LeadController.update as RequestHandler);
router.delete('/:id', LeadController.delete as RequestHandler);
router.post('/:id/convert-to-client', LeadController.convertToClient as RequestHandler);
router.post('/:id/convert-to-job', LeadController.convertToJob as RequestHandler);

export default router;
