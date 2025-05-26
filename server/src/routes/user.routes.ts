import { Router, RequestHandler } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticateUser, requireAdmin } from '../middleware/auth';

const router = Router();

// All routes require authentication and admin role
router.use(authenticateUser as RequestHandler);
router.use(requireAdmin as RequestHandler);

// List all users in the company (Admin only)
router.get('/', UserController.listUsers as RequestHandler);

// Invite a new user (Admin only)
router.post('/invite', UserController.inviteUser as RequestHandler);

// Deactivate a user (Admin only)
router.delete('/:id', UserController.deactivateUser as RequestHandler);

export default router;
