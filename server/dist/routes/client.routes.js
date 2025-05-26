"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_controller_1 = require("../controllers/client.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Apply authentication middleware
router.use(auth_1.authenticateUser);
// Define routes 
router.post('/', client_controller_1.ClientController.create);
router.get('/', client_controller_1.ClientController.findAll);
router.get('/search', client_controller_1.ClientController.search);
// GET /api/clients/:id - fetch client details for details page
router.get('/:id', client_controller_1.ClientController.getDetails);
router.put('/:id', client_controller_1.ClientController.update);
router.delete('/:id', client_controller_1.ClientController.delete);
exports.default = router;
