"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobItemService = void 0;
const prisma_1 = require("../config/prisma");
const not_found_error_1 = require("../errors/not-found-error");
class JobItemService {
    async getJobItems(jobId) {
        return prisma_1.prisma.jobItem.findMany({
            where: { jobId },
            include: {
                pricebookItem: true,
                taxRate: true
            },
            orderBy: { createdAt: 'asc' }
        });
    }
    async getJobItem(id) {
        const jobItem = await prisma_1.prisma.jobItem.findUnique({
            where: { id },
            include: {
                pricebookItem: true,
                taxRate: true
            }
        });
        if (!jobItem) {
            throw new not_found_error_1.NotFoundError(`Job item with ID ${id} not found`);
        }
        return jobItem;
    }
    async addJobItem(data) {
        var _a, _b, _c;
        // If pricebookItemId is provided, get default values from pricebook
        if (data.pricebookItemId) {
            const pricebookItem = await prisma_1.prisma.pricebookItem.findUnique({
                where: { id: data.pricebookItemId }
            });
            if (pricebookItem) {
                // Use pricebook values as defaults
                data.name = data.name || pricebookItem.name;
                data.description = data.description || pricebookItem.description || '';
                data.price = data.price || pricebookItem.price;
                data.cost = (_a = data.cost) !== null && _a !== void 0 ? _a : pricebookItem.cost;
                data.isTaxable = (_b = data.isTaxable) !== null && _b !== void 0 ? _b : pricebookItem.isTaxable;
                data.isService = (_c = data.isService) !== null && _c !== void 0 ? _c : (pricebookItem.type === 'Service');
            }
        }
        // If taxRateId is not provided and item is taxable, use default tax rate
        if (data.isTaxable && !data.taxRateId) {
            const defaultTaxRate = await prisma_1.prisma.taxRate.findFirst({
                where: {
                    isDefault: true,
                    isActive: true
                }
            });
            if (defaultTaxRate) {
                data.taxRateId = defaultTaxRate.id;
            }
        }
        // Create the job item
        const jobItem = await prisma_1.prisma.jobItem.create({
            data,
            include: {
                pricebookItem: true,
                taxRate: true
            }
        });
        // Update job total
        await this.updateJobTotals(data.jobId);
        return jobItem;
    }
    async calculateItemTotal(price, quantity, discount = 0, isTaxable, taxRateId, amountPaid = 0) {
        // Calculate pre-tax total
        const discountAmount = Number((discount || 0).toFixed(2));
        const baseTotal = Number((price * quantity).toFixed(2));
        let netTotal = Number((baseTotal - discountAmount).toFixed(2));
        // Calculate tax if applicable
        let taxAmount = 0;
        if (isTaxable && taxRateId) {
            const taxRate = await prisma_1.prisma.taxRate.findUnique({
                where: { id: taxRateId }
            });
            if (taxRate) {
                taxAmount = Number(((netTotal * taxRate.rate) / 100).toFixed(2));
            }
        }
        const total = Number((netTotal + taxAmount).toFixed(2));
        const balance = Number((total - amountPaid).toFixed(2));
        return {
            netTotal,
            taxAmount,
            total,
            balance
        };
    }
    async updateJobItem(id, data) {
        var _a, _b, _c, _d, _e, _f;
        const jobItem = await prisma_1.prisma.jobItem.findUnique({
            where: { id },
            include: {
                paymentItems: {
                    where: {
                        payment: {
                            isDeleted: false
                        }
                    },
                    include: {
                        payment: true
                    }
                },
                pricebookItem: true,
                taxRate: true
            }
        });
        if (!jobItem) {
            throw new not_found_error_1.NotFoundError(`Job item with ID ${id} not found`);
        }
        // If we're setting taxable to false, clear tax rate
        if (data.isTaxable === false) {
            data.taxRateId = null;
        }
        // If we're setting taxable to true and there's no tax rate specified, use default
        if (data.isTaxable === true && !data.taxRateId && !jobItem.taxRateId) {
            const defaultTaxRate = await prisma_1.prisma.taxRate.findFirst({
                where: {
                    isDefault: true,
                    isActive: true
                }
            });
            if (defaultTaxRate) {
                data.taxRateId = defaultTaxRate.id;
            }
        }
        // Calculate amount already paid
        const amountPaid = jobItem.paymentItems.reduce((sum, paymentItem) => sum + Number(paymentItem.amount), 0);
        // Recalculate totals if price-affecting fields changed
        const totals = await this.calculateItemTotal((_a = data.price) !== null && _a !== void 0 ? _a : jobItem.price, (_b = data.quantity) !== null && _b !== void 0 ? _b : jobItem.quantity, (_d = (_c = data.discount) !== null && _c !== void 0 ? _c : jobItem.discount) !== null && _d !== void 0 ? _d : 0, (_e = data.isTaxable) !== null && _e !== void 0 ? _e : jobItem.isTaxable, (_f = data.taxRateId) !== null && _f !== void 0 ? _f : jobItem.taxRateId, amountPaid);
        // Only include fields that are present in data
        const updateData = Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, ((data.name !== undefined) && { name: data.name })), ((data.description !== undefined) && { description: data.description })), ((data.price !== undefined) && { price: Number(data.price) })), ((data.quantity !== undefined) && { quantity: Number(data.quantity) })), ((data.cost !== undefined) && { cost: Number(data.cost) })), ((data.discount !== undefined) && { discount: Number(data.discount) })), ((data.isTaxable !== undefined) && { isTaxable: data.isTaxable })), ((data.isService !== undefined) && { isService: data.isService })), ((data.taxRateId !== undefined) && { taxRateId: data.taxRateId })), { netTotal: totals.netTotal, taxAmount: totals.taxAmount, total: totals.total, balance: totals.balance });
        // Update job item with new totals
        const updatedItem = await prisma_1.prisma.jobItem.update({
            where: { id },
            data: updateData,
            include: {
                pricebookItem: true,
                taxRate: true
            }
        });
        // Update job totals
        await this.updateJobTotals(updatedItem.jobId);
        return updatedItem;
    }
    async deleteJobItem(id) {
        const jobItem = await prisma_1.prisma.jobItem.findUnique({
            where: { id },
            include: {
                paymentItems: true
            }
        });
        if (!jobItem) {
            throw new not_found_error_1.NotFoundError(`Job item with ID ${id} not found`);
        }
        const jobId = jobItem.jobId;
        // Check if there are any payment items linked to this job item
        if (jobItem.paymentItems && jobItem.paymentItems.length > 0) {
            // Use a transaction to ensure atomic operations
            await prisma_1.prisma.$transaction(async (tx) => {
                // First delete all payment items related to this job item
                await tx.paymentItem.deleteMany({
                    where: { jobItemId: id }
                });
                // Then delete the job item
                await tx.jobItem.delete({
                    where: { id }
                });
            });
        }
        else {
            // If no payment items, simply delete the job item
            await prisma_1.prisma.jobItem.delete({
                where: { id }
            });
        }
        // Update job total
        await this.updateJobTotals(jobId);
        return { success: true, jobId };
    }
    async updateJobTotals(jobId) {
        // Get all job items
        const jobItems = await prisma_1.prisma.jobItem.findMany({
            where: { jobId },
            include: { taxRate: true }
        });
        // Calculate subtotal (price * quantity - discount) for all items
        const subtotal = jobItems.reduce((sum, item) => {
            const lineTotal = (item.price * item.quantity);
            const lineDiscount = item.discount || 0;
            return sum + (lineTotal - lineDiscount);
        }, 0);
        // Calculate tax
        const tax = jobItems.reduce((sum, item) => {
            var _a;
            if (!item.isTaxable)
                return sum;
            const taxRate = ((_a = item.taxRate) === null || _a === void 0 ? void 0 : _a.rate) || 0;
            const lineTotal = (item.price * item.quantity);
            const lineDiscount = item.discount || 0;
            return sum + ((lineTotal - lineDiscount) * (taxRate / 100));
        }, 0);
        // Calculate total
        const total = subtotal + tax;
        // Get existing payments
        const payments = await prisma_1.prisma.payment.findMany({
            where: {
                jobId,
                status: 'Completed'
            }
        });
        const paidAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
        const balance = total - paidAmount;
        // Update the job with new totals
        await prisma_1.prisma.job.update({
            where: { id: jobId },
            data: {
                subtotal,
                tax,
                total,
                balance
            }
        });
        return { subtotal, tax, total, balance };
    }
    // Utility: Update all taxable items to use the job's taxRateId
    async updateAllItemsTaxRate(jobId, taxRateId) {
        await prisma_1.prisma.jobItem.updateMany({
            where: {
                jobId,
                isTaxable: true
            },
            data: {
                taxRateId
            }
        });
        await this.updateJobTotals(jobId);
    }
}
exports.JobItemService = JobItemService;
