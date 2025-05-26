import { Request, Response } from 'express';
import { z } from 'zod';
import { NotificationService } from '../services/notification.service';
import { NotificationType } from '@prisma/client';

const createNotificationSchema = z.object({
  message: z.string().min(1),
  type: z.nativeEnum(NotificationType),
  recipient: z.string().optional(),
  jobId: z.number().optional(),
  clientId: z.number().optional()
});

export class NotificationController {
  static async create(req: Request, res: Response) {
    try {
      const validatedData = createNotificationSchema.parse(req.body);
      const companyId = req.user.companyId;

      const notification = await NotificationService.create({
        ...validatedData,
        companyId
      });

      res.status(201).json(notification);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ errors: error.errors });
      }
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async list(req: Request, res: Response) {
    try {
      const companyId = req.user.companyId;
      const { limit, type, recipient, isRead } = req.query;

      const notifications = await NotificationService.list({
        companyId,
        limit: limit ? parseInt(limit as string) : undefined,
        type: type as NotificationType | undefined,
        recipient: recipient as string | undefined,
        isRead: isRead ? isRead === 'true' : undefined
      });

      res.json(notifications);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async markAsRead(req: Request, res: Response) {
    try {
      const notificationId = parseInt(req.params.id);
      const companyId = req.user.companyId;

      const notification = await NotificationService.markAsRead(notificationId, companyId);
      res.json(notification);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }

  static async markAllAsRead(req: Request, res: Response) {
    try {
      const companyId = req.user.companyId;
      const { recipient } = req.query;

      await NotificationService.markAllAsRead(companyId, recipient as string | undefined);
      res.sendStatus(204);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An error occurred';
      res.status(500).json({ message });
    }
  }
}
