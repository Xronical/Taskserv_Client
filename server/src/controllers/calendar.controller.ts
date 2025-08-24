import { Request, Response } from 'express';
import { z } from 'zod';
import { CalendarService } from '../services/calendar.service';
import { RequestWithCompany } from '../types/custom';

const calendarEventSchema = z.object({
  title: z.string().min(2),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  userId: z.number().optional(),
  jobId: z.number().optional()
});

export class CalendarController {
  static async create(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const validatedData = calendarEventSchema.parse(req.body);

      const event = await CalendarService.create({
        ...validatedData,
        startTime: new Date(validatedData.startTime),
        endTime: new Date(validatedData.endTime),
        companyId: req.companyId
      });

      res.status(201).json(event);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(400).json({ message });
    }
  }

  static async findAll(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const userId = req.query.userId ? parseInt(req.query.userId as string) : undefined;
      const events = await CalendarService.findAll(req.companyId, userId);
      
      res.json(events);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async findById(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid event ID' });
      }

      const event = await CalendarService.findById(id, req.companyId);
      if (!event) {
        return res.status(404).json({ message: 'Calendar event not found' });
      }

      res.json(event);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }
  static async update(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid event ID' });
      }
      
      const validatedData = calendarEventSchema.partial().parse(req.body);
      
      // Create a clean updateData object with proper date conversions
      const updateData: {
        title?: string;
        startTime?: Date;
        endTime?: Date;
        userId?: number | null;
        jobId?: number | null;
      } = {};
      
      // Only add properties that are present in validatedData
      if (validatedData.title !== undefined) updateData.title = validatedData.title;
      if (validatedData.userId !== undefined) updateData.userId = validatedData.userId;
      if (validatedData.jobId !== undefined) updateData.jobId = validatedData.jobId;
      
      // Convert string dates to Date objects
      if (validatedData.startTime) updateData.startTime = new Date(validatedData.startTime);
      if (validatedData.endTime) updateData.endTime = new Date(validatedData.endTime);

      // Validate dates
      if (updateData.startTime && updateData.endTime && updateData.startTime > updateData.endTime) {
        return res.status(400).json({ message: 'Start time cannot be after end time' });
      }

      const event = await CalendarService.update(id, req.companyId, updateData);
      
      // Include a flag indicating if this was a job-related event for the client to show appropriate feedback
      res.json({
        ...event,
        _meta: {
          isJobEvent: !!event.jobId
        }
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      
      console.error('Error updating calendar event:', error);
      const message = error instanceof Error ? error.message : 'An error occurred';
      
      // Send appropriate status code based on error
      if (message.includes('not found')) {
        return res.status(404).json({ message });
      }
      
      res.status(400).json({ message });
    }
  }

  static async delete(req: RequestWithCompany, res: Response) {
    try {
      if (!req.companyId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: 'Invalid event ID' });
      }

      await CalendarService.delete(id, req.companyId);
      res.status(204).send();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }
}
