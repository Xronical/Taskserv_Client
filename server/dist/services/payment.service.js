"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentService = void 0;
const client_1 = require("@prisma/client");
const not_found_error_1 = require("../errors/not-found-error");
const email_service_1 = require("./email.service");
const prisma = new client_1.PrismaClient();
const emailService = new email_service_1.EmailService();
class PaymentService {
    /**
     * Create a new payment
     */
    async createPayment(data) {
        // Check if invoice exists if provided
        if (data.invoiceId) {
            const invoice = await prisma.invoice.findUnique({
                where: { id: data.invoiceId }
            });
            if (!invoice) {
                throw new not_found_error_1.NotFoundError('Invoice not found');
            }
        }
        // Start a transaction to handle payment creation and balance updates 
        return prisma.$transaction(async (tx) => {
            // Create the payment first
            const payment = await tx.payment.create({
                data: {
                    amount: data.amount,
                    paymentMethod: data.paymentMethod,
                    transactionId: data.transactionId,
                    status: data.status || 'Completed',
                    description: data.description,
                    invoiceId: data.invoiceId,
                    jobId: data.jobId,
                    clientId: data.clientId,
                    companyId: data.companyId,
                    collectedById: data.collectedById,
                    tip: data.tip || 0,
                    emailReceipt: data.emailReceipt || false,
                    // Create payment items if provided
                    paymentItems: data.paymentItems && data.paymentItems.length > 0 ? {
                        create: data.paymentItems.map(item => ({
                            jobItemId: item.jobItemId,
                            amount: item.amount
                        }))
                    } : undefined
                },
                include: {
                    paymentItems: true
                }
            });
            // Update job item balances if payment items exist
            if (data.paymentItems && data.paymentItems.length > 0) {
                for (const item of data.paymentItems) {
                    const jobItem = await tx.jobItem.findUnique({
                        where: { id: item.jobItemId }
                    });
                    if (jobItem) {
                        // Calculate item totals properly
                        const subtotal = Number((jobItem.price * jobItem.quantity).toFixed(2));
                        const discount = Number((jobItem.discount || 0).toFixed(2));
                        const netTotal = Number((subtotal - discount).toFixed(2));
                        // Get tax rate if applicable
                        let taxAmount = 0;
                        if (jobItem.isTaxable && jobItem.taxRateId) {
                            const taxRate = await tx.taxRate.findUnique({
                                where: { id: jobItem.taxRateId }
                            });
                            if (taxRate) {
                                taxAmount = Number((netTotal * (taxRate.rate / 100)).toFixed(2));
                            }
                        }
                        const itemTotal = Number((netTotal + taxAmount).toFixed(2));
                        // Get all valid payments for this item
                        const existingPayments = await tx.paymentItem.findMany({
                            where: {
                                jobItemId: jobItem.id,
                                payment: {
                                    isDeleted: false
                                }
                            }
                        });
                        const totalPaid = Number(existingPayments.reduce((sum, pi) => sum + Number(pi.amount), 0).toFixed(2));
                        const newAmount = Number(item.amount.toFixed(2));
                        const newBalance = Number((itemTotal - (totalPaid + newAmount)).toFixed(2));
                        await tx.jobItem.update({
                            where: { id: item.jobItemId },
                            data: {
                                total: itemTotal,
                                balance: newBalance
                            }
                        });
                    }
                }
            }
            // Update job total balance if needed
            if (data.jobId) {
                // Get job items with payments and tax rates
                const jobItems = await tx.jobItem.findMany({
                    where: { jobId: data.jobId },
                    include: {
                        paymentItems: {
                            include: {
                                payment: {
                                    select: {
                                        isDeleted: true,
                                        amount: true
                                    }
                                }
                            }
                        },
                        taxRate: true
                    }
                });
                const totals = jobItems.reduce((acc, item) => {
                    // Calculate item totals
                    const subtotal = Number((item.price * item.quantity).toFixed(2));
                    const discount = Number((item.discount || 0).toFixed(2));
                    const netTotal = Number((subtotal - discount).toFixed(2));
                    // Calculate tax
                    let taxAmount = 0;
                    if (item.isTaxable && item.taxRate) {
                        taxAmount = Number((netTotal * (item.taxRate.rate / 100)).toFixed(2));
                    }
                    const itemTotal = Number((netTotal + taxAmount).toFixed(2));
                    // Sum all non-deleted payments
                    const totalPaid = item.paymentItems
                        .filter(pi => !pi.payment.isDeleted)
                        .reduce((sum, pi) => sum + Number(pi.payment.amount), 0);
                    return {
                        subtotal: Number((acc.subtotal + subtotal).toFixed(2)),
                        tax: Number((acc.tax + taxAmount).toFixed(2)),
                        total: Number((acc.total + itemTotal).toFixed(2)),
                        balance: Number((acc.total + itemTotal - totalPaid).toFixed(2))
                    };
                }, { subtotal: 0, tax: 0, total: 0, balance: 0 });
                await tx.job.update({
                    where: { id: data.jobId },
                    data: {
                        subtotal: totals.subtotal,
                        tax: totals.tax,
                        total: totals.total,
                        balance: totals.balance
                    }
                });
            }
            // Update invoice balance and status if this payment is for an invoice
            if (data.invoiceId) {
                const invoice = await tx.invoice.findUnique({
                    where: { id: data.invoiceId }
                });
                if (invoice) {
                    // Calculate new balance
                    const newBalance = Number((invoice.balance - data.amount).toFixed(2));
                    let newStatus = invoice.status;
                    if (newBalance <= 0) {
                        newStatus = 'Paid';
                    }
                    else if (newBalance < invoice.total) {
                        newStatus = 'PartiallyPaid';
                    }
                    await tx.invoice.update({
                        where: { id: data.invoiceId },
                        data: {
                            balance: newBalance,
                            status: newStatus,
                            paidAt: newBalance <= 0 ? new Date() : undefined
                        }
                    });
                }
            }
            return payment;
        });
    }
    /**
     * Get payments by company ID
     */
    async getPaymentsByCompany(companyId) {
        return prisma.payment.findMany({
            where: {
                companyId,
                isDeleted: false
            },
            orderBy: { paymentDate: 'desc' },
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true
                    }
                },
                job: {
                    select: {
                        id: true,
                        title: true
                    }
                },
                invoice: {
                    select: {
                        id: true,
                        total: true,
                        balance: true
                    }
                },
                collectedBy: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        });
    }
    /**
     * Get payments by client ID
     */
    async getPaymentsByClient(clientId, companyId) {
        return prisma.payment.findMany({
            where: {
                clientId,
                companyId,
                isDeleted: false
            },
            orderBy: { paymentDate: 'desc' },
            include: {
                job: {
                    select: {
                        id: true,
                        title: true
                    }
                },
                invoice: {
                    select: {
                        id: true,
                        total: true,
                        balance: true
                    }
                },
                collectedBy: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        });
    } /**
     * Get payments by job ID
     */
    async getPaymentsByJob(jobId, companyId) {
        return prisma.payment.findMany({
            where: {
                jobId,
                companyId,
                isDeleted: false
            },
            orderBy: { paymentDate: 'desc' },
            include: {
                client: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                invoice: {
                    select: {
                        id: true,
                        total: true,
                        balance: true
                    }
                },
                collectedBy: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                paymentItems: {
                    include: {
                        jobItem: {
                            select: {
                                id: true,
                                name: true,
                                price: true,
                                quantity: true
                            }
                        }
                    }
                }
            }
        });
    }
    /**
     * Get payments by invoice ID
     */
    async getPaymentsByInvoice(invoiceId, companyId) {
        return prisma.payment.findMany({
            where: {
                invoiceId,
                companyId,
                isDeleted: false
            },
            orderBy: { paymentDate: 'desc' },
            include: {
                client: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                job: {
                    select: {
                        id: true,
                        title: true
                    }
                },
                collectedBy: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        });
    }
    /**
     * Get a payment by ID
     */
    async getPaymentById(id, companyId) {
        return prisma.payment.findFirst({
            where: {
                id,
                companyId,
                isDeleted: false
            },
            include: {
                client: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true
                    }
                },
                job: {
                    select: {
                        id: true,
                        title: true
                    }
                },
                invoice: {
                    select: {
                        id: true,
                        total: true,
                        balance: true
                    }
                },
                collectedBy: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        });
    }
    /**
     * Update a payment
     */
    async updatePayment(id, companyId, data) {
        const payment = await this.getPaymentById(id, companyId);
        if (!payment) {
            throw new not_found_error_1.NotFoundError('Payment not found');
        }
        // If amount changed and invoice exists, adjust the invoice balance
        if (data.amount !== undefined && payment.invoiceId) {
            const amountDifference = data.amount - payment.amount;
            // Update invoice balance: increase if new amount is less, decrease if new amount is more
            await prisma.invoice.update({
                where: { id: payment.invoiceId },
                data: { balance: { increment: -amountDifference } }
            });
        }
        return prisma.payment.update({
            where: { id },
            data
        });
    }
    /**
     * Delete a payment (soft delete)
     */
    async deletePayment(id, companyId) {
        const payment = await this.getPaymentById(id, companyId);
        if (!payment) {
            throw new not_found_error_1.NotFoundError('Payment not found');
        }
        return prisma.$transaction(async (tx) => {
            // Get payment items before deleting
            const paymentItems = await tx.paymentItem.findMany({
                where: { paymentId: id },
                include: { jobItem: true }
            });
            // Restore job item balances
            for (const paymentItem of paymentItems) {
                const jobItem = paymentItem.jobItem;
                if (jobItem) {
                    await tx.jobItem.update({
                        where: { id: jobItem.id },
                        data: {
                            balance: {
                                increment: paymentItem.amount
                            }
                        }
                    });
                }
            }
            // If payment has an invoice, update the invoice balance
            if (payment.invoiceId) {
                await tx.invoice.update({
                    where: { id: payment.invoiceId },
                    data: { balance: { increment: payment.amount } }
                });
            }
            // Update job total balance if needed
            if (payment.jobId) {
                const jobItems = await tx.jobItem.findMany({
                    where: { jobId: payment.jobId }
                });
                const totalBalance = jobItems.reduce((sum, item) => sum + (item.balance || 0), 0);
                await tx.job.update({
                    where: { id: payment.jobId },
                    data: { balance: totalBalance }
                });
            }
            // Mark payment as deleted
            return tx.payment.update({
                where: { id },
                data: { isDeleted: true }
            });
        });
    }
    /**
     * Send a receipt for a payment
     */
    async sendReceipt(id, companyId) {
        const payment = await this.getPaymentById(id, companyId);
        if (!payment) {
            throw new not_found_error_1.NotFoundError('Payment not found');
        }
        // Send email receipt using Email Service
        await emailService.sendPaymentReceipt(id, companyId);
        // Update payment to mark receipt as sent
        return prisma.payment.update({
            where: { id },
            data: { receiptSent: true }
        });
    }
}
exports.PaymentService = PaymentService;
