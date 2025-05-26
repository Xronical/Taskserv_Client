"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const pricebookController = __importStar(require("../controllers/pricebook.controller"));
const auth_1 = require("../middleware/auth");
const prisma_1 = require("../config/prisma");
const router = (0, express_1.Router)();
// Debug endpoint - available without authentication
router.get('/debug', async (req, res) => {
    try {
        const items = await prisma_1.prisma.pricebookItem.findMany({
            include: { inventory: true }
        });
        res.json({
            count: items.length,
            items
        });
    }
    catch (error) {
        console.error('Debug error:', error);
        res.status(500).json({ error: 'Error fetching pricebook items' });
    }
});
router.use(auth_1.authenticateUser); // Require authentication for all other pricebook routes
// Metadata routes
router.get('/metadata', pricebookController.getAllMetadata);
router.get('/metadata/categories', pricebookController.getCategories);
router.get('/metadata/types', pricebookController.getTypes);
router.get('/metadata/brands', pricebookController.getBrands);
// Main CRUD routes
router.get('/', pricebookController.listItems);
router.post('/', pricebookController.createItem);
router.get('/:id', pricebookController.getItem);
router.put('/:id', pricebookController.updateItem);
router.delete('/:id', pricebookController.deleteItem);
exports.default = router;
