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
                job: {
                    include: {
                        client: true
                    }
                }
            }
        });
    }
    static async findAll(companyId, userId) {
        return prisma_1.prisma.calendarEvent.findMany({
            where: Object.assign({ companyId }, (userId ? { userId } : {})),
            include: {
                user: true,
                job: {
                    include: {
                        client: true
                    }
                }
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
                job: {
                    include: {
                        client: true
                    }
                }
            }
        });
    }
    static async update(id, companyId, data) {
        // First verify event exists and belongs to company
        const event = await this.findById(id, companyId);
        if (!event) {
            throw new Error('Calendar event not found or does not belong to company');
        } // Update the calendar event
        const updatedEvent = await prisma_1.prisma.calendarEvent.update({
            where: { id },
            data,
            include: {
                user: true,
                job: {
                    include: {
                        client: true
                    }
                }
            }
        });
        // If this event is linked to a job and has a time change, update the job's schedule too
        if (event.jobId && (data.startTime || data.endTime)) {
            await this.syncJobWithCalendarEvent(event.jobId, data.startTime, data.endTime);
        }
        return updatedEvent;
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
    /**
     * Syncs a job's schedule with its calendar event
     * This is called when a calendar event is dragged to update the job's schedule
     */
    static async syncJobWithCalendarEvent(jobId, startTime, endTime) {
        if (!startTime && !endTime) {
            return; // Nothing to update
        }
        try {
            // Get the job to find its company ID and current status
            const job = await prisma_1.prisma.job.findUnique({
                where: { id: jobId },
                select: {
                    companyId: true,
                    status: true,
                    title: true
                }
            });
            if (!job) {
                console.error(`Cannot sync calendar: Job #${jobId} not found`);
                throw new Error(`Job #${jobId} not found`);
            }
            // Don't update jobs that are completed or cancelled
            if (job.status === 'Completed' || job.status === 'Cancelled') {
                console.warn(`Skipping calendar sync for ${job.status} job #${jobId}`);
                return;
            }
            // Update job's scheduled dates
            const updateData = {};
            if (startTime)
                updateData.scheduledAt = startTime;
            if (endTime)
                updateData.endTime = endTime;
            // If job is unscheduled, mark it as scheduled
            if (job.status === 'Unscheduled') {
                console.log(`Job #${jobId} was unscheduled, marking as scheduled`);
                Object.assign(updateData, { status: 'Scheduled' });
            }
            await prisma_1.prisma.job.update({
                where: { id: jobId },
                data: updateData
            });
            console.log(`Successfully synced job #${jobId} schedule with calendar event`, updateData);
        }
        catch (error) {
            console.error(`Failed to sync job #${jobId} with calendar event:`, error);
            throw error; // Re-throw to allow controller to handle the error
        }
    }
}
exports.CalendarService = CalendarService;
