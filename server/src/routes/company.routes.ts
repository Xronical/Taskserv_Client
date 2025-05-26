import { Router, RequestHandler } from 'express';
import { CompanyController } from '../controllers/company.controller';

const router = Router();

router.post('/', CompanyController.create as RequestHandler);

export default router;
