import { Router, RequestHandler } from 'express';
import { CalendarController } from '../controllers/calendar.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all calendar routes
router.use(authenticateUser as RequestHandler);

// Calendar routes
router.post('/', CalendarController.create as RequestHandler);
router.get('/', CalendarController.findAll as RequestHandler);
router.get('/:id', CalendarController.findById as RequestHandler);
router.put('/:id', CalendarController.update as RequestHandler);
router.delete('/:id', CalendarController.delete as RequestHandler);

export default router;
