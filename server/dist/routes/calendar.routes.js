"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const calendar_controller_1 = require("../controllers/calendar.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Apply authentication middleware to all calendar routes
router.use(auth_1.authenticateUser);
// Calendar routes
router.post('/', calendar_controller_1.CalendarController.create);
router.get('/', calendar_controller_1.CalendarController.findAll);
router.get('/:id', calendar_controller_1.CalendarController.findById);
router.put('/:id', calendar_controller_1.CalendarController.update);
router.delete('/:id', calendar_controller_1.CalendarController.delete);
exports.default = router;
