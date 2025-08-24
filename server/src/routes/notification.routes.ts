import { Router, RequestHandler } from 'express';
import { NotificationController } from '../controllers/notification.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

router.use(authenticateUser as RequestHandler); // All notification routes require authentication

// Create a new notification
router.post('/', NotificationController.create);

// List notifications with optional filters
router.get('/', NotificationController.list);

// Mark a notification as read
router.put('/:id/read', NotificationController.markAsRead);

// Mark all notifications as read
router.put('/read-all', NotificationController.markAllAsRead);

export default router;
