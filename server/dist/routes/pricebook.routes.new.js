"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const pricebook_controller_1 = __importDefault(require("../controllers/pricebook.controller"));
const router = (0, express_1.Router)();
const controller = new pricebook_controller_1.default();
// router.use(authenticateUser as RequestHandler); // Require authentication for all pricebook routes
// Main CRUD routes
router.get('/', controller.listItems);
router.post('/', controller.createItem);
router.get('/:id', controller.getItem);
router.put('/:id', controller.updateItem);
router.delete('/:id', controller.deleteItem);
// Metadata routes
router.get('/metadata/categories', controller.getCategories);
router.get('/metadata/types', controller.getTypes);
router.get('/metadata/brands', controller.getBrands);
exports.default = router;
