import { Router, RequestHandler } from 'express';
import { CalendarSettingsController } from '../controllers/calendarSettings.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all calendar settings routes
router.use(authenticateUser as RequestHandler);

// Calendar settings routes
router.get('/', CalendarSettingsController.getSettings as RequestHandler);
router.put('/', CalendarSettingsController.updateSettings as RequestHandler);

export default router;
