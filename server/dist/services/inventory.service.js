"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryService = void 0;
const prisma_1 = require("../config/prisma");
class InventoryService {
    constructor(prismaClient = prisma_1.prisma) {
        this.prismaClient = prismaClient;
    }
    async listItems(companyId) {
        return this.prismaClient.inventoryItem.findMany({
            where: {
                companyId,
                isActive: true
            }
        });
    }
    async updateItem(id, data) {
        return this.prismaClient.inventoryItem.update({
            where: { id },
            data
        });
    }
    async createItem(data) {
        return this.prismaClient.inventoryItem.create({
            data
        });
    }
    async findById(id, companyId) {
        return this.prismaClient.inventoryItem.findFirst({
            where: {
                id,
                companyId,
                isActive: true
            }
        });
    }
    async deleteItem(id, companyId) {
        return this.prismaClient.inventoryItem.update({
            where: { id },
            data: { isActive: false }
        });
    }
}
exports.InventoryService = InventoryService;
