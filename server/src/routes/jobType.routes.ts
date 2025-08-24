import { Router, RequestHandler } from 'express';
import { JobTypeController } from '../controllers/jobType.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateUser as RequestHandler);

// Get all job types for the company
router.get('/', JobTypeController.getAll as RequestHandler);

// Create a new job type
router.post('/', JobTypeController.create as RequestHandler);

// Update a job type
router.put('/:id', JobTypeController.update as RequestHandler);

// Delete a job type
router.delete('/:id', JobTypeController.delete as RequestHandler);

export default router;
