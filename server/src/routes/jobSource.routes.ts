import { Router, RequestHandler } from 'express';
import { JobSourceController } from '../controllers/jobSource.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateUser as RequestHandler);

// Get all job sources
router.get('/', JobSourceController.getAll as RequestHandler);

// Create a new job source
router.post('/', JobSourceController.create as RequestHandler);

// Update a job source
router.put('/:id', JobSourceController.update as RequestHandler);

// Delete a job source
router.delete('/:id', JobSourceController.delete as RequestHandler);

export default router;
