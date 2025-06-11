"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)();
router.post('/register', (0, auditLog_1.auditAuth)('USER_REGISTER'), auth_controller_1.AuthController.register);
router.post('/login', (0, auditLog_1.auditAuth)('USER_LOGIN'), auth_controller_1.AuthController.login);
exports.default = router;
