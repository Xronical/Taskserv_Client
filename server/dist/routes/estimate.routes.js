"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const estimate_controller_1 = require("../controllers/estimate.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Apply authentication to all routes
router.use(auth_1.authenticateUser);
// CRUD routes
router.post('/', estimate_controller_1.EstimateController.create);
router.get('/', estimate_controller_1.EstimateController.findAll);
router.get('/:id', estimate_controller_1.EstimateController.findById);
router.put('/:id', estimate_controller_1.EstimateController.update);
router.patch('/:id/status', estimate_controller_1.EstimateController.updateStatus);
router.delete('/:id', estimate_controller_1.EstimateController.delete);
// Additional routes
router.post('/:id/convert', estimate_controller_1.EstimateController.convertToJob);
router.get('/pricebook', estimate_controller_1.EstimateController.getAvailablePricebookItems);
router.get('/:id/pdf', estimate_controller_1.EstimateController.generatePDF);
router.post('/:id/email', estimate_controller_1.EstimateController.sendEmail);
exports.default = router;
