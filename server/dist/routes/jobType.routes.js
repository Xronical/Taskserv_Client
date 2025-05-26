"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const jobType_controller_1 = require("../controllers/jobType.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Apply authentication middleware to all routes
router.use(auth_1.authenticateUser);
// Get all job types for the company
router.get('/', jobType_controller_1.JobTypeController.getAll);
// Create a new job type
router.post('/', jobType_controller_1.JobTypeController.create);
// Update a job type
router.put('/:id', jobType_controller_1.JobTypeController.update);
// Delete a job type
router.delete('/:id', jobType_controller_1.JobTypeController.delete);
exports.default = router;
