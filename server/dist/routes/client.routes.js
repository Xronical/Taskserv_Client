"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_controller_1 = require("../controllers/client.controller");
const auth_1 = require("../middleware/auth");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)();
// Apply authentication middleware
router.use(auth_1.authenticateUser);
// Define routes 
router.post('/', (0, auditLog_1.auditLog)('CLIENT_CREATED', 'Client'), client_controller_1.ClientController.create);
router.get('/', client_controller_1.ClientController.findAll);
router.get('/search', client_controller_1.ClientController.search);
// Client number-based routes (company-isolated numbering)
router.get('/number/:clientNumber', client_controller_1.ClientController.getDetailsByClientNumber);
// GET /api/clients/:id - fetch client details for details page
router.get('/:id', client_controller_1.ClientController.getDetails);
router.put('/:id', (0, auditLog_1.auditLog)('CLIENT_UPDATED', 'Client'), client_controller_1.ClientController.update);
router.delete('/:id', (0, auditLog_1.auditLog)('CLIENT_DELETED', 'Client'), client_controller_1.ClientController.delete);
exports.default = router;
