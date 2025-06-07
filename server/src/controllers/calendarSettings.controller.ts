import { Request, Response } from 'express';
import { z } from 'zod';
import { CalendarSettingsService } from '../services/calendarSettings.service';
import { RequestWithCompany } from '../types/custom';
import { NotFoundError, BadRequestError } from '../errors';

// Validation schema for day settings
const daySettingSchema = z.object({
  working: z.boolean(),
  start: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  end: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
});

// Validation schema for visible hours
const visibleHoursSchema = z.object({
  from: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  to: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
});

// Validation schema for calendar settings update
const calendarSettingsSchema = z.object({
  daySettings: z.record(z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']), daySettingSchema).optional(),
  visibleHours: visibleHoursSchema.optional(),
  showDoneJobs: z.boolean().optional(),
  colorBy: z.enum(['Tech', 'JobType', 'Status']).optional(),
  scheduleFormat: z.string().max(500).optional()
});

export class CalendarSettingsController {
  /**
   * Get calendar settings for the current company
   */
  static async getSettings(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const settings = await CalendarSettingsService.getForCompany(req.companyId);
      res.json(settings);
    } catch (error) {
      console.error('Error fetching calendar settings:', error);
      const message = error instanceof Error ? error.message : 'An error occurred';
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({ message });
      }
      
      res.status(500).json({ message });
    }
  }

  /**
   * Update calendar settings for the current company
   */
  static async updateSettings(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      // Validate the request data
      const validatedData = calendarSettingsSchema.parse(req.body);
      
      // Update the settings
      const settings = await CalendarSettingsService.update(req.companyId, validatedData);
      
      res.json(settings);
    } catch (error) {
      console.error('Error updating calendar settings:', error);
      
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      
      const message = error instanceof Error ? error.message : 'An error occurred';
      
      if (error instanceof NotFoundError) {
        return res.status(404).json({ message });
      }
      
      if (error instanceof BadRequestError) {
        return res.status(400).json({ message });
      }
      
      res.status(500).json({ message });
    }
  }
}
