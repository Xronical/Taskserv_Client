import { Router, RequestHandler } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { auditAuth } from '../middleware/auditLog';

const router = Router();

router.post('/register', auditAuth('USER_REGISTER'), AuthController.register as RequestHandler);
router.post('/login', auditAuth('USER_LOGIN'), AuthController.login as RequestHandler);

export default router;
