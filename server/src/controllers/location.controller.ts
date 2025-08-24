import { Request, Response } from 'express';
import { LocationService, LocationData } from '../services/location.service';
import { z } from 'zod';

const locationService = new LocationService();

// Validation schema for location data
const locationDataSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().optional(),
  deviceId: z.string().optional(),
  batteryLevel: z.number().min(0).max(100).optional(),
  isMoving: z.boolean().optional(),
});

export class LocationController {
  /**
   * Update the current user's location
   */
  static async updateUserLocation(req: Request, res: Response) {
    try {
      const userId = req.user.id;
      
      // Validate input data
      const validatedData = locationDataSchema.parse(req.body);
      
      // Update location in database
      const location = await locationService.updateUserLocation(userId, validatedData);
      
      res.json({ success: true, data: location });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          error: 'Invalid location data', 
          details: error.errors 
        });
      }
      
      console.error('Error updating user location:', error);
      res.status(500).json({ error: 'Failed to update location' });
    }
  }
  
  /**
   * Get the current user's most recent location
   */
  static async getUserLocation(req: Request, res: Response) {
    try {
      const userId = req.user.id;
      const location = await locationService.getUserLocation(userId);
      
      if (!location) {
        return res.status(404).json({ error: 'No location data found for user' });
      }
      
      res.json({ success: true, data: location });
    } catch (error) {
      console.error('Error fetching user location:', error);
      res.status(500).json({ error: 'Failed to fetch location' });
    }
  }
  
  /**
   * Get a specific user's location (admin only)
   */
  static async getSpecificUserLocation(req: Request, res: Response) {
    try {
      // Only admins can fetch other users' locations
      if (req.user.role !== 'Admin' && req.user.id !== parseInt(req.params.userId)) {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }
      
      const location = await locationService.getUserLocation(userId);
      
      if (!location) {
        return res.status(404).json({ error: 'No location data found for user' });
      }
      
      res.json({ success: true, data: location });
    } catch (error) {
      console.error('Error fetching user location:', error);
      res.status(500).json({ error: 'Failed to fetch location' });
    }
  }
  
  /**
   * Get location history for the current user
   */
  static async getUserLocationHistory(req: Request, res: Response) {
    try {
      const userId = req.user.id;
      const startTime = req.query.startTime ? new Date(req.query.startTime as string) : undefined;
      const endTime = req.query.endTime ? new Date(req.query.endTime as string) : undefined;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      
      const locations = await locationService.getUserLocationHistory(
        userId,
        startTime,
        endTime,
        limit
      );
      
      res.json({ success: true, data: locations });
    } catch (error) {
      console.error('Error fetching user location history:', error);
      res.status(500).json({ error: 'Failed to fetch location history' });
    }
  }
  
  /**
   * Get all user locations for the company (admin/dispatcher only)
   */
  static async getCompanyUserLocations(req: Request, res: Response) {
    try {
      // Only admins and dispatchers can see all user locations
      if (req.user.role !== 'Admin' && req.user.role !== 'Dispatcher') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      const companyId = req.user.companyId;
      const locations = await locationService.getCompanyUserLocations(companyId);
      
      res.json({ success: true, data: locations });
    } catch (error) {
      console.error('Error fetching company user locations:', error);
      res.status(500).json({ error: 'Failed to fetch company user locations' });
    }
  }
}
