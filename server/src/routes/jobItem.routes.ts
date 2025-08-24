import { Router, RequestHandler } from 'express';
import { JobItemController } from '../controllers/jobItem.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication middleware
router.use(authenticateUser as RequestHandler);

// Job item routes for a job
router.get('/jobs/:jobId/items', JobItemController.getJobItems as RequestHandler);
router.post('/jobs/:jobId/items', JobItemController.createJobItem as RequestHandler);

// Job item routes for specific item
router.put('/job-items/:id', JobItemController.updateJobItem as RequestHandler);
router.delete('/job-items/:id', JobItemController.deleteJobItem as RequestHandler);

export default router;
