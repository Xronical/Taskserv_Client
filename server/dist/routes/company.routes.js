"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const company_controller_1 = require("../controllers/company.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Apply authentication middleware to numbering settings routes
router.get('/numbering-settings', auth_1.authenticateUser, company_controller_1.CompanyController.getNumberingSettings);
router.put('/numbering-settings', auth_1.authenticateUser, company_controller_1.CompanyController.updateNumberingSettings);
// Company creation route (no auth needed for initial company creation during registration)
router.post('/', company_controller_1.CompanyController.create);
exports.default = router;
