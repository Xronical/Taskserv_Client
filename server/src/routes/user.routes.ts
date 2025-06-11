import { Router, RequestHandler } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticateUser, requireAdmin } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(authenticateUser as RequestHandler);

// List all users in the company (Admin only)
router.get('/', requireAdmin as RequestHandler, UserController.listUsers as RequestHandler);

// Get user by ID (Admin or the user themselves)
router.get('/:id', UserController.getUserById as RequestHandler);

// Update user (Admin or the user themselves)
router.put('/:id', UserController.updateUser as RequestHandler);

// Invite a new user (Admin only)
router.post('/invite', requireAdmin as RequestHandler, UserController.inviteUser as RequestHandler);

// Toggle user status (activate/deactivate) (Admin only)
router.put('/:id/status', requireAdmin as RequestHandler, UserController.toggleUserStatus as RequestHandler);

// Deactivate a user (Admin only) - legacy endpoint
router.delete('/:id', requireAdmin as RequestHandler, UserController.deactivateUser as RequestHandler);

export default router;
