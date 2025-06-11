"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = require("../controllers/user.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// All routes require authentication
router.use(auth_1.authenticateUser);
// List all users in the company (Admin only)
router.get('/', auth_1.requireAdmin, user_controller_1.UserController.listUsers);
// Get user by ID (Admin or the user themselves)
router.get('/:id', user_controller_1.UserController.getUserById);
// Update user (Admin or the user themselves)
router.put('/:id', user_controller_1.UserController.updateUser);
// Invite a new user (Admin only)
router.post('/invite', auth_1.requireAdmin, user_controller_1.UserController.inviteUser);
// Toggle user status (activate/deactivate) (Admin only)
router.put('/:id/status', auth_1.requireAdmin, user_controller_1.UserController.toggleUserStatus);
// Deactivate a user (Admin only) - legacy endpoint
router.delete('/:id', auth_1.requireAdmin, user_controller_1.UserController.deactivateUser);
exports.default = router;
