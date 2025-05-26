"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CalendarService = void 0;
const prisma_1 = require("../config/prisma");
class CalendarService {
    static async create(data) {
        return prisma_1.prisma.calendarEvent.create({
            data,
            include: {
                user: true,
                job: true
            }
        });
    }
    static async findAll(companyId, userId) {
        return prisma_1.prisma.calendarEvent.findMany({
            where: Object.assign({ companyId }, (userId ? { userId } : {})),
            include: {
                user: true,
                job: true
            },
            orderBy: {
                startTime: 'asc'
            }
        });
    }
    static async findById(id, companyId) {
        return prisma_1.prisma.calendarEvent.findFirst({
            where: {
                id,
                companyId
            },
            include: {
                user: true,
                job: true
            }
        });
    }
    static async update(id, companyId, data) {
        // First verify event exists and belongs to company
        const event = await this.findById(id, companyId);
        if (!event) {
            throw new Error('Calendar event not found or does not belong to company');
        }
        return prisma_1.prisma.calendarEvent.update({
            where: { id },
            data,
            include: {
                user: true,
                job: true
            }
        });
    }
    static async delete(id, companyId) {
        // First verify event exists and belongs to company
        const event = await this.findById(id, companyId);
        if (!event) {
            throw new Error('Calendar event not found or does not belong to company');
        }
        return prisma_1.prisma.calendarEvent.delete({
            where: { id }
        });
    }
}
exports.CalendarService = CalendarService;
