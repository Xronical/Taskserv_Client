"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = require("../controllers/user.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// All routes require authentication and admin role
router.use(auth_1.authenticateUser);
router.use(auth_1.requireAdmin);
// List all users in the company (Admin only)
router.get('/', user_controller_1.UserController.listUsers);
// Invite a new user (Admin only)
router.post('/invite', user_controller_1.UserController.inviteUser);
// Deactivate a user (Admin only)
router.delete('/:id', user_controller_1.UserController.deactivateUser);
exports.default = router;
