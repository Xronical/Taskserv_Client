"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaxRateService = void 0;
const prisma_1 = require("../config/prisma");
const not_found_error_1 = require("../errors/not-found-error");
class TaxRateService {
    static async findAll(companyId) {
        return prisma_1.prisma.taxRate.findMany({
            where: {
                companyId,
                isActive: true
            },
            orderBy: { name: 'asc' }
        });
    }
    static async findById(id, companyId) {
        console.log(`TaxRateService.findById - Searching for tax rate with ID ${id} for company ${companyId}`);
        // First check if the tax rate exists at all, regardless of company
        const anyTaxRate = await prisma_1.prisma.taxRate.findUnique({
            where: { id }
        });
        if (anyTaxRate && anyTaxRate.companyId !== companyId) {
            console.warn(`TaxRateService.findById - Found tax rate ID ${id} but it belongs to company ${anyTaxRate.companyId}, not ${companyId}`);
        }
        // Then look for a tax rate with the specific company ID
        const taxRate = await prisma_1.prisma.taxRate.findFirst({
            where: {
                id,
                companyId
            }
        });
        if (!taxRate) {
            console.error(`TaxRateService.findById - Tax rate with ID ${id} not found for company ${companyId}`);
            throw new not_found_error_1.NotFoundError(`Tax rate with ID ${id} not found`);
        }
        console.log(`TaxRateService.findById - Successfully found tax rate:`, taxRate);
        return taxRate;
    }
    static async create(data) {
        var _a, _b, _c;
        // Ensure sensible defaults
        const taxRateData = Object.assign(Object.assign({}, data), { isActive: (_a = data.isActive) !== null && _a !== void 0 ? _a : true, isDefault: (_b = data.isDefault) !== null && _b !== void 0 ? _b : false, isGrouped: (_c = data.isGrouped) !== null && _c !== void 0 ? _c : false });
        // If this is set as default, clear other defaults first
        if (taxRateData.isDefault) {
            await this.clearDefaultTaxRates(data.companyId);
        }
        return prisma_1.prisma.taxRate.create({
            data: taxRateData
        });
    }
    static async update(id, companyId, data) {
        // Check if tax rate exists
        const existingTaxRate = await prisma_1.prisma.taxRate.findFirst({
            where: {
                id,
                companyId
            }
        });
        if (!existingTaxRate) {
            throw new not_found_error_1.NotFoundError(`Tax rate with ID ${id} not found`);
        }
        // If setting as default, clear other defaults first
        if (data.isDefault) {
            await this.clearDefaultTaxRates(companyId);
        }
        return prisma_1.prisma.taxRate.update({
            where: { id },
            data
        });
    }
    static async delete(id, companyId) {
        // Check if tax rate exists
        const existingTaxRate = await prisma_1.prisma.taxRate.findFirst({
            where: {
                id,
                companyId
            }
        });
        if (!existingTaxRate) {
            throw new not_found_error_1.NotFoundError(`Tax rate with ID ${id} not found`);
        }
        // Check if this tax rate is currently used by any job items
        const usedByJobItems = await prisma_1.prisma.jobItem.findFirst({
            where: { taxRateId: id }
        });
        if (usedByJobItems) {
            // Instead of hard deleting, mark as inactive if it's being used
            await prisma_1.prisma.taxRate.update({
                where: { id },
                data: { isActive: false }
            });
        }
        else {
            // If not used, we can hard delete
            await prisma_1.prisma.taxRate.delete({
                where: { id }
            });
        }
        // If this was a default tax rate, we need to set another one as default
        if (existingTaxRate.isDefault) {
            const anotherTaxRate = await prisma_1.prisma.taxRate.findFirst({
                where: {
                    companyId,
                    isActive: true,
                    id: { not: id }
                }
            });
            if (anotherTaxRate) {
                await prisma_1.prisma.taxRate.update({
                    where: { id: anotherTaxRate.id },
                    data: { isDefault: true }
                });
            }
        }
    }
    static async clearDefaultTaxRates(companyId) {
        await prisma_1.prisma.taxRate.updateMany({
            where: {
                companyId,
                isDefault: true
            },
            data: { isDefault: false }
        });
    }
    static async getDefaultTaxRate(companyId) {
        return prisma_1.prisma.taxRate.findFirst({
            where: {
                companyId,
                isDefault: true,
                isActive: true
            }
        });
    }
}
exports.TaxRateService = TaxRateService;
