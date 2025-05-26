"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const notification_controller_1 = require("../controllers/notification.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticateUser); // All notification routes require authentication
// Create a new notification
router.post('/', notification_controller_1.NotificationController.create);
// List notifications with optional filters
router.get('/', notification_controller_1.NotificationController.list);
// Mark a notification as read
router.put('/:id/read', notification_controller_1.NotificationController.markAsRead);
// Mark all notifications as read
router.put('/read-all', notification_controller_1.NotificationController.markAllAsRead);
exports.default = router;
