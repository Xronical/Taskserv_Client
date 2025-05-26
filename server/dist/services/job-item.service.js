"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobItemService = void 0;
const client_1 = require("@prisma/client");
const not_found_error_1 = require("../errors/not-found-error");
const prisma = new client_1.PrismaClient();
class JobItemService {
    /**
     * Calculate total and tax for a job item
     */
    async calculateItemTotal(price, quantity, discount = 0, isTaxable = true, taxRateId = null, amountPaid = 0) {
        // Calculate base subtotal (price * quantity)
        const subtotal = Number((price * quantity).toFixed(2));
        // Calculate net total after discount
        const discountAmount = Number((discount || 0).toFixed(2));
        const netTotal = Number((subtotal - discountAmount).toFixed(2));
        // Calculate tax
        let taxAmount = 0;
        if (isTaxable && taxRateId) {
            const taxRate = await prisma.taxRate.findUnique({
                where: { id: taxRateId }
            });
            if (taxRate) {
                taxAmount = Number((netTotal * (taxRate.rate / 100)).toFixed(2));
            }
        }
        // Calculate final total and balance
        const total = Number((netTotal + taxAmount).toFixed(2));
        const balance = Number((total - amountPaid).toFixed(2));
        return {
            subtotal,
            netTotal,
            taxAmount,
            total,
            balance
        };
    }
    /**
     * Create a new job item
     */
    async createJobItem(data) {
        var _a, _b, _c;
        // If pricebookItemId is provided, get default values from pricebook
        if (data.pricebookItemId) {
            const pricebookItem = await prisma.pricebookItem.findUnique({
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
            const defaultTaxRate = await prisma.taxRate.findFirst({
                where: {
                    isDefault: true,
                    isActive: true
                }
            });
            if (defaultTaxRate) {
                data.taxRateId = defaultTaxRate.id;
            }
        }
        // Calculate initial totals (no payments yet)
        const totals = await this.calculateItemTotal(data.price, data.quantity, data.discount, data.isTaxable, data.taxRateId, 0 // No payments yet
        );
        // Create job item with proper totals and balance fields
        const jobItem = await prisma.jobItem.create({
            data: Object.assign(Object.assign({}, data), { price: Number(data.price), quantity: Number(data.quantity), cost: Number(data.cost), discount: data.discount ? Number(data.discount) : 0, netTotal: totals.netTotal, taxAmount: totals.taxAmount, total: totals.total, balance: totals.total, amountPaid: 0 // No payments yet
             })
        });
        // Update job totals
        await this.updateJobTotals(jobItem.jobId);
        return jobItem;
    }
    /**
     * Update a job item
     */
    async updateJobItem(id, data) {
        var _a, _b, _c, _d, _e, _f;
        const jobItem = await prisma.jobItem.findUnique({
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
                taxRate: true
            }
        });
        if (!jobItem) {
            throw new not_found_error_1.NotFoundError('Job item not found');
        }
        // Calculate amount already paid
        const amountPaid = jobItem.paymentItems.reduce((sum, pi) => sum + Number(pi.amount), 0);
        // Recalculate totals if price-affecting fields changed
        const totals = await this.calculateItemTotal((_a = data.price) !== null && _a !== void 0 ? _a : jobItem.price, (_b = data.quantity) !== null && _b !== void 0 ? _b : jobItem.quantity, (_d = (_c = data.discount) !== null && _c !== void 0 ? _c : jobItem.discount) !== null && _d !== void 0 ? _d : 0, (_e = data.isTaxable) !== null && _e !== void 0 ? _e : jobItem.isTaxable, (_f = data.taxRateId) !== null && _f !== void 0 ? _f : jobItem.taxRateId, amountPaid);
        // Update job item with new totals
        const updatedItem = await prisma.jobItem.update({
            where: { id },
            data: Object.assign(Object.assign(Object.assign(Object.assign(Object.assign(Object.assign({}, data), (data.price !== undefined && { price: Number(data.price) })), (data.quantity !== undefined && { quantity: Number(data.quantity) })), (data.cost !== undefined && { cost: Number(data.cost) })), (data.discount !== undefined && { discount: Number(data.discount) })), { netTotal: totals.netTotal, taxAmount: totals.taxAmount, total: totals.total, balance: totals.balance, amountPaid: amountPaid })
        });
        // Update job totals
        await this.updateJobTotals(updatedItem.jobId);
        return updatedItem;
    }
    /**
     * Update job totals
     */
    async updateJobTotals(jobId) {
        const jobItems = await prisma.jobItem.findMany({
            where: { jobId },
            include: {
                paymentItems: {
                    where: {
                        payment: {
                            isDeleted: false
                        }
                    }
                }
            }
        });
        // Calculate totals from all job items
        const totals = jobItems.reduce((acc, item) => {
            return {
                subtotal: Number((acc.subtotal + item.netTotal).toFixed(2)),
                netTotal: Number((acc.netTotal + item.netTotal).toFixed(2)),
                taxAmount: Number((acc.taxAmount + item.taxAmount).toFixed(2)),
                total: Number((acc.total + item.total).toFixed(2)),
                balance: Number((acc.balance + item.balance).toFixed(2))
            };
        }, { subtotal: 0, netTotal: 0, taxAmount: 0, total: 0, balance: 0 });
        // Update job with new totals
        await prisma.job.update({
            where: { id: jobId },
            data: {
                subtotal: totals.netTotal,
                tax: totals.taxAmount,
                total: totals.total,
                balance: totals.balance
            }
        });
    }
}
exports.JobItemService = JobItemService;
