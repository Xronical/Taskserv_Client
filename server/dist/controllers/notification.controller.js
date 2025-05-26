"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationController = void 0;
const zod_1 = require("zod");
const notification_service_1 = require("../services/notification.service");
const client_1 = require("@prisma/client");
const createNotificationSchema = zod_1.z.object({
    message: zod_1.z.string().min(1),
    type: zod_1.z.nativeEnum(client_1.NotificationType),
    recipient: zod_1.z.string().optional(),
    jobId: zod_1.z.number().optional(),
    clientId: zod_1.z.number().optional()
});
class NotificationController {
    static async create(req, res) {
        try {
            const validatedData = createNotificationSchema.parse(req.body);
            const companyId = req.user.companyId;
            const notification = await notification_service_1.NotificationService.create(Object.assign(Object.assign({}, validatedData), { companyId }));
            res.status(201).json(notification);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({ errors: error.errors });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async list(req, res) {
        try {
            const companyId = req.user.companyId;
            const { limit, type, recipient, isRead } = req.query;
            const notifications = await notification_service_1.NotificationService.list({
                companyId,
                limit: limit ? parseInt(limit) : undefined,
                type: type,
                recipient: recipient,
                isRead: isRead ? isRead === 'true' : undefined
            });
            res.json(notifications);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async markAsRead(req, res) {
        try {
            const notificationId = parseInt(req.params.id);
            const companyId = req.user.companyId;
            const notification = await notification_service_1.NotificationService.markAsRead(notificationId, companyId);
            res.json(notification);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async markAllAsRead(req, res) {
        try {
            const companyId = req.user.companyId;
            const { recipient } = req.query;
            await notification_service_1.NotificationService.markAllAsRead(companyId, recipient);
            res.sendStatus(204);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
}
exports.NotificationController = NotificationController;
