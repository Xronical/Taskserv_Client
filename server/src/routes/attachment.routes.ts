import { Router, RequestHandler } from 'express';
import { FileAttachmentController } from '../controllers/fileAttachment.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

router.use(authenticateUser as RequestHandler);

// Attachment routes
router.get('/jobs/:jobId/attachments', FileAttachmentController.findAllByJobId as RequestHandler);
router.post('/jobs/:jobId/attachments', FileAttachmentController.create as RequestHandler);
router.delete('/attachments/:id', FileAttachmentController.delete as RequestHandler);
router.post('/attachments/:id/send', FileAttachmentController.sendAttachment as RequestHandler);

export default router;
