import { Router, RequestHandler } from 'express';
import { LocationController } from '../controllers/location.controller';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// All location routes require authentication
router.use(authenticateUser as RequestHandler);

// Routes for user's own location
router.post('/', LocationController.updateUserLocation as RequestHandler);
router.get('/', LocationController.getUserLocation as RequestHandler);
router.get('/history', LocationController.getUserLocationHistory as RequestHandler);

// Admin/dispatcher routes for tracking team
router.get('/company', LocationController.getCompanyUserLocations as RequestHandler);
router.get('/user/:userId', LocationController.getSpecificUserLocation as RequestHandler);

export default router;
