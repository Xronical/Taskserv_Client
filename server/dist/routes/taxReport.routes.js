"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const taxReport_controller_1 = require("../controllers/taxReport.controller");
const router = (0, express_1.Router)();
// GET /reports/tax - Generate tax report
router.get('/tax', taxReport_controller_1.generateTaxReport);
// GET /reports/tax/statistics - Get tax statistics for dashboard
router.get('/tax/statistics', taxReport_controller_1.getTaxStatistics);
// GET /reports/tax/job/:jobId - Get tax breakdown for a specific job
router.get('/tax/job/:jobId', taxReport_controller_1.getJobTaxBreakdown);
exports.default = router;
