"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_routes_1 = __importDefault(require("./auth.routes"));
const client_routes_1 = __importDefault(require("./client.routes"));
const estimate_routes_1 = __importDefault(require("./estimate.routes"));
const invoice_routes_1 = __importDefault(require("./invoice.routes"));
const invoiceTemplate_routes_1 = __importDefault(require("./invoiceTemplate.routes"));
const job_routes_1 = __importDefault(require("./job.routes"));
const jobItem_routes_1 = __importDefault(require("./jobItem.routes"));
const jobType_routes_1 = __importDefault(require("./jobType.routes"));
const jobSource_routes_1 = __importDefault(require("./jobSource.routes"));
const lead_routes_1 = __importDefault(require("./lead.routes"));
const company_routes_1 = __importDefault(require("./company.routes"));
const user_routes_1 = __importDefault(require("./user.routes"));
const calendar_routes_1 = __importDefault(require("./calendar.routes"));
const calendarSettings_routes_1 = __importDefault(require("./calendarSettings.routes"));
const debug_routes_1 = __importDefault(require("./debug.routes"));
const pricebook_routes_1 = __importDefault(require("./pricebook.routes"));
const notification_routes_1 = __importDefault(require("./notification.routes"));
const location_routes_1 = __importDefault(require("./location.routes"));
const taxRate_routes_1 = __importDefault(require("./taxRate.routes"));
const payment_routes_1 = __importDefault(require("./payment.routes"));
const taxReport_routes_1 = __importDefault(require("./taxReport.routes"));
const paymentReport_routes_1 = __importDefault(require("./paymentReport.routes"));
const itemsServicesReport_routes_1 = __importDefault(require("./itemsServicesReport.routes"));
const auditLog_routes_1 = __importDefault(require("./auditLog.routes"));
const prisma_1 = require("../config/prisma");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const router = (0, express_1.Router)();
router.use('/auth', auth_routes_1.default);
router.use('/companies', company_routes_1.default);
router.use('/clients', client_routes_1.default);
router.use('/estimates', estimate_routes_1.default);
router.use('/invoices', invoice_routes_1.default);
router.use('/invoice-templates', invoiceTemplate_routes_1.default);
router.use('/jobs', job_routes_1.default);
router.use('/job-types', jobType_routes_1.default);
router.use('/job-sources', jobSource_routes_1.default);
router.use('/leads', lead_routes_1.default);
router.use('/users', user_routes_1.default);
router.use('/calendar', calendar_routes_1.default);
router.use('/calendar-settings', calendarSettings_routes_1.default);
router.use('/debug', debug_routes_1.default);
router.use('/pricebook', pricebook_routes_1.default);
router.use('/notifications', notification_routes_1.default);
router.use('/tax-rates', taxRate_routes_1.default);
router.use('/location', location_routes_1.default);
router.use('/payments', payment_routes_1.default);
router.use('/reports/tax', taxReport_routes_1.default);
router.use('/reports/payment', paymentReport_routes_1.default);
router.use('/reports/items-services', itemsServicesReport_routes_1.default);
router.use('/audit', auditLog_routes_1.default);
router.use('/', jobItem_routes_1.default);
router.get('/health', (async (req, res) => {
    try {
        await prisma_1.prisma.$queryRaw `SELECT 1`;
        res.json({ status: 'ok', db: 'connected' });
    }
    catch (e) {
        res.status(500).json({ status: 'error', db: 'disconnected', error: e instanceof Error ? e.message : e });
    }
}));
// Test endpoint to list all files in the uploads directory
router.get('/uploads-info', ((req, res) => {
    try {
        const uploadsDir = path_1.default.join(__dirname, '../../uploads');
        if (!fs_1.default.existsSync(uploadsDir)) {
            return res.status(404).json({
                status: 'error',
                message: 'Uploads directory does not exist',
                path: uploadsDir
            });
        }
        const files = fs_1.default.readdirSync(uploadsDir).map(file => {
            const filePath = path_1.default.join(uploadsDir, file);
            const stats = fs_1.default.statSync(filePath);
            return {
                name: file,
                path: filePath,
                size: stats.size,
                isDirectory: stats.isDirectory(),
                created: stats.birthtime,
                url: `/uploads/${file}`
            };
        });
        res.json({
            status: 'ok',
            uploadsPath: uploadsDir,
            files
        });
    }
    catch (e) {
        res.status(500).json({
            status: 'error',
            message: e instanceof Error ? e.message : String(e)
        });
    }
}));
exports.default = router;
