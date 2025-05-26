"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const taxRate_controller_1 = require("../controllers/taxRate.controller");
const auth_1 = require("../middleware/auth");
const responseHandler_1 = require("../middleware/responseHandler");
const router = (0, express_1.Router)();
// Apply middleware to all tax rate routes
router.use(auth_1.authenticateUser);
router.use(responseHandler_1.responseHandler);
// GET /tax-rates - Get all tax rates
router.get('/', taxRate_controller_1.getTaxRates);
// GET /tax-rates/:id - Get a single tax rate
router.get('/:id', taxRate_controller_1.getTaxRate);
// POST /tax-rates - Create a new tax rate
router.post('/', taxRate_controller_1.createTaxRate);
// PUT /tax-rates/:id - Update a tax rate
router.put('/:id', taxRate_controller_1.updateTaxRate);
// DELETE /tax-rates/:id - Delete a tax rate
router.delete('/:id', taxRate_controller_1.deleteTaxRate);
exports.default = router;
