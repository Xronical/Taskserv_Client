"use strict";
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PricebookService = void 0;
const prisma_1 = require("../config/prisma");
class PricebookService {
    constructor(prismaClient = prisma_1.prisma) {
        this.prismaClient = prismaClient;
    }
    async listItems(companyId, filters, limit = 100) {
        // Build where clause based on filters
        const where = Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({ companyId }, ((filters === null || filters === void 0 ? void 0 : filters.type) && { type: filters.type })), ((filters === null || filters === void 0 ? void 0 : filters.category) && { category: filters.category })), ((filters === null || filters === void 0 ? void 0 : filters.isActive) !== undefined && { isActive: filters.isActive })), ((filters === null || filters === void 0 ? void 0 : filters.isInventoried) !== undefined && { isInventoried: filters.isInventoried })), ((filters === null || filters === void 0 ? void 0 : filters.isTaxable) !== undefined && { isTaxable: filters.isTaxable }));
        // Add search functionality if search term is provided
        if (filters === null || filters === void 0 ? void 0 : filters.search) {
            where.OR = [
                { name: { contains: filters.search, mode: 'insensitive' } },
                { description: { contains: filters.search, mode: 'insensitive' } },
                { brand: { contains: filters.search, mode: 'insensitive' } },
                { modelNumber: { contains: filters.search, mode: 'insensitive' } }
            ];
        }
        return this.prismaClient.pricebookItem.findMany({
            where,
            orderBy: {
                name: 'asc'
            },
            include: {
                inventory: true
            },
            take: limit
        });
    }
    async createItem(data) {
        var _a, _b, _c, _d;
        return this.prismaClient.pricebookItem.create({
            data: {
                name: data.name,
                description: data.description,
                price: data.price,
                cost: data.cost || 0,
                type: data.type,
                category: data.category,
                modelNumber: data.modelNumber,
                brand: data.brand,
                isBookable: (_a = data.isBookable) !== null && _a !== void 0 ? _a : false,
                isInventoried: (_b = data.isInventoried) !== null && _b !== void 0 ? _b : false,
                isTaxable: (_c = data.isTaxable) !== null && _c !== void 0 ? _c : true,
                isActive: (_d = data.isActive) !== null && _d !== void 0 ? _d : true,
                companyId: data.companyId
            },
            include: {
                inventory: true
            }
        });
    }
    async updateItem(data) {
        const { id } = data, updateData = __rest(data, ["id"]);
        return this.prismaClient.pricebookItem.update({
            where: { id },
            data: updateData
        });
    }
    async findById(id, companyId) {
        return this.prismaClient.pricebookItem.findFirst({
            where: {
                id,
                companyId
            }
        });
    }
    async deleteItem(id) {
        return this.prismaClient.pricebookItem.delete({
            where: { id }
        });
    }
    async getCategories(companyId) {
        const items = await this.prismaClient.pricebookItem.findMany({
            where: {
                companyId,
                NOT: { category: null }
            },
            select: { category: true },
            distinct: ['category']
        });
        return items.map(item => item.category).filter(Boolean);
    }
    async getTypes(companyId) {
        const items = await this.prismaClient.pricebookItem.findMany({
            where: {
                companyId
            },
            select: { type: true },
            distinct: ['type']
        });
        return items.map(item => item.type);
    }
    async getBrands(companyId) {
        const items = await this.prismaClient.pricebookItem.findMany({
            where: {
                companyId,
                NOT: { brand: null }
            },
            select: { brand: true },
            distinct: ['brand']
        });
        return items.map(item => item.brand).filter(Boolean);
    }
}
exports.PricebookService = PricebookService;
