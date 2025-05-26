"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const inventory_controller_1 = require("../controllers/inventory.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const controller = new inventory_controller_1.InventoryController();
router.use(auth_1.authenticateUser); // Require authentication for all inventory routes
router.get('/', controller.listItems);
router.post('/', controller.createItem);
router.put('/:id', controller.updateItem);
exports.default = router;
