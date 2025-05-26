"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const jobSource_controller_1 = require("../controllers/jobSource.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Apply authentication middleware to all routes
router.use(auth_1.authenticateUser);
// Get all job sources
router.get('/', jobSource_controller_1.JobSourceController.getAll);
// Create a new job source
router.post('/', jobSource_controller_1.JobSourceController.create);
// Update a job source
router.put('/:id', jobSource_controller_1.JobSourceController.update);
// Delete a job source
router.delete('/:id', jobSource_controller_1.JobSourceController.delete);
exports.default = router;
