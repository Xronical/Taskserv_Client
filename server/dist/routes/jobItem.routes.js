"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const jobItem_controller_1 = require("../controllers/jobItem.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Apply authentication middleware
router.use(auth_1.authenticateUser);
// Job item routes for a job
router.get('/jobs/:jobId/items', jobItem_controller_1.JobItemController.getJobItems);
router.post('/jobs/:jobId/items', jobItem_controller_1.JobItemController.createJobItem);
// Job item routes for specific item
router.put('/job-items/:id', jobItem_controller_1.JobItemController.updateJobItem);
router.delete('/job-items/:id', jobItem_controller_1.JobItemController.deleteJobItem);
exports.default = router;
