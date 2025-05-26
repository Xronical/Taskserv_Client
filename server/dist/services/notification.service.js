"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const prisma_1 = require("../config/prisma");
class NotificationService {
    static async create(data) {
        return prisma_1.prisma.notification.create({
            data: Object.assign(Object.assign(Object.assign(Object.assign({}, data), { company: { connect: { id: data.companyId } } }), (data.jobId ? { job: { connect: { id: data.jobId } } } : {})), (data.clientId ? { client: { connect: { id: data.clientId } } } : {}))
        });
    }
    static async list(params) {
        return prisma_1.prisma.notification.findMany({
            where: Object.assign(Object.assign(Object.assign({ companyId: params.companyId }, (params.type ? { type: params.type } : {})), (params.recipient ? { recipient: params.recipient } : {})), (typeof params.isRead === 'boolean' ? { isRead: params.isRead } : {})),
            orderBy: {
                createdAt: 'desc'
            },
            take: params.limit || 50,
            include: {
                job: {
                    select: {
                        title: true,
                        status: true
                    }
                },
                client: {
                    select: {
                        name: true,
                        email: true
                    }
                }
            }
        });
    }
    static async markAsRead(id, companyId) {
        return prisma_1.prisma.notification.update({
            where: {
                id,
                companyId
            },
            data: {
                isRead: true
            }
        });
    }
    static async markAllAsRead(companyId, recipient) {
        return prisma_1.prisma.notification.updateMany({
            where: Object.assign(Object.assign({ companyId }, (recipient ? { recipient } : {})), { isRead: false }),
            data: {
                isRead: true
            }
        });
    }
}
exports.NotificationService = NotificationService;
