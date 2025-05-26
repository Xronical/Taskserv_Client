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
exports.EstimateService = void 0;
const prisma_1 = require("../config/prisma");
const client_1 = require("@prisma/client");
const estimate_status_service_1 = require("./estimate-status.service");
const bad_request_error_1 = require("../errors/bad-request-error");
const defaultInclude = {
    client: true,
    company: true,
    jobs: true,
    items: {
        include: {
            pricebookItem: true
        }
    }
};
class EstimateService {
    static async create(data) {
        const { items, clientId, companyId } = data, rest = __rest(data, ["items", "clientId", "companyId"]);
        // Calculate total including tax
        const total = items.reduce((sum, item) => {
            const itemTotal = item.price * item.quantity;
            const taxAmount = ((item.tax || 0) * itemTotal) / 100;
            return sum + itemTotal + taxAmount;
        }, 0); // Create estimate with nested items
        const createData = Object.assign(Object.assign({}, rest), { total, client: { connect: { id: clientId } }, company: { connect: { id: companyId } } });
        // Add items relationship
        createData.items = {
            create: items.map(item => (Object.assign({ name: item.name, description: item.description, quantity: item.quantity, price: item.price, tax: item.tax || 0 }, (item.pricebookItemId ? {
                pricebookItem: { connect: { id: item.pricebookItemId } }
            } : {}))))
        };
        return await prisma_1.prisma.estimate.create({
            data: createData,
            include: defaultInclude
        });
    }
    static async findAll(companyId) {
        return prisma_1.prisma.estimate.findMany({
            where: { companyId },
            include: defaultInclude,
            orderBy: { id: 'desc' }
        });
    }
    static async findById(id, companyId) {
        return prisma_1.prisma.estimate.findFirst({
            where: { id, companyId },
            include: defaultInclude
        });
    }
    static async update(id, companyId, data) {
        const estimate = await this.findById(id, companyId);
        if (!estimate) {
            throw new bad_request_error_1.BadRequestError('Estimate not found');
        }
        const { items, clientId } = data, rest = __rest(data, ["items", "clientId"]);
        if (items) {
            // Calculate new total
            const total = items.reduce((sum, item) => {
                const itemTotal = item.price * item.quantity;
                const taxAmount = ((item.tax || 0) * itemTotal) / 100;
                return sum + itemTotal + taxAmount;
            }, 0);
            // Prepare update data
            const updateData = Object.assign(Object.assign(Object.assign({}, rest), { total }), (clientId ? { client: { connect: { id: clientId } } } : {})); // Add items relationship
            updateData.items = {
                deleteMany: {},
                create: items.map(item => (Object.assign({ name: item.name, description: item.description, quantity: item.quantity, price: item.price, tax: item.tax || 0 }, (item.pricebookItemId ? {
                    pricebookItem: { connect: { id: item.pricebookItemId } }
                } : {}))))
            };
            return prisma_1.prisma.estimate.update({
                where: { id },
                data: updateData,
                include: defaultInclude
            });
        }
        // If no items to update, just update the estimate
        return prisma_1.prisma.estimate.update({
            where: { id },
            data: Object.assign(Object.assign({}, rest), (clientId ? { client: { connect: { id: clientId } } } : {})),
            include: defaultInclude
        });
    }
    static async updateStatus(id, companyId, newStatus) {
        const estimate = await this.findById(id, companyId);
        if (!estimate) {
            throw new bad_request_error_1.BadRequestError('Estimate not found');
        }
        // Validate status transition
        estimate_status_service_1.EstimateStatusValidator.validateTransition(estimate.status, newStatus);
        return prisma_1.prisma.estimate.update({
            where: { id },
            data: { status: newStatus },
            include: defaultInclude
        });
    }
    static async delete(id, companyId) {
        const estimate = await this.findById(id, companyId);
        if (!estimate) {
            throw new bad_request_error_1.BadRequestError('Estimate not found');
        }
        // Items will be cascade deleted due to the schema relation
        await prisma_1.prisma.estimate.delete({
            where: { id }
        });
    }
    static async convertToJob(id, companyId) {
        const estimate = await this.findById(id, companyId);
        if (!estimate) {
            throw new bad_request_error_1.BadRequestError('Estimate not found');
        }
        if (estimate.status !== client_1.EstimateStatus.Approved) {
            throw new bad_request_error_1.BadRequestError('Only approved estimates can be converted to jobs');
        }
        const [job, updatedEstimate] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.job.create({
                data: {
                    title: estimate.title,
                    description: estimate.description,
                    status: 'Submitted',
                    client: { connect: { id: estimate.clientId } },
                    company: { connect: { id: estimate.companyId } },
                    estimate: { connect: { id: estimate.id } }
                }
            }),
            prisma_1.prisma.estimate.update({
                where: { id },
                data: { status: client_1.EstimateStatus.Won },
                include: defaultInclude
            })
        ]);
        return {
            estimate: updatedEstimate,
            jobId: job.id
        };
    }
    static async getAvailablePricebookItems(companyId) {
        return prisma_1.prisma.pricebookItem.findMany({
            where: { companyId },
            orderBy: { name: 'asc' }
        });
    }
}
exports.EstimateService = EstimateService;
