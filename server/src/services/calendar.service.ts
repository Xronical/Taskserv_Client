import { prisma } from '../config/prisma';
import type { CalendarEvent } from '.prisma/client';
import { JobService } from './job.service';

export class CalendarService {  static async create(data: {
    title: string;
    startTime: Date;
    endTime: Date;
    userId?: number;
    companyId: number;
    jobId?: number;
  }): Promise<CalendarEvent> {    return prisma.calendarEvent.create({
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
  static async findAll(companyId: number, userId?: number): Promise<CalendarEvent[]> {    return prisma.calendarEvent.findMany({
      where: {
        companyId,
        ...(userId ? { userId } : {})
      },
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
  static async findById(id: number, companyId: number): Promise<CalendarEvent | null> {
    return prisma.calendarEvent.findFirst({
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
  static async update(
    id: number,
    companyId: number,
    data: {
      title?: string;
      startTime?: Date;
      endTime?: Date;
      userId?: number | null;
      jobId?: number | null;
    }
  ): Promise<CalendarEvent> {
    // First verify event exists and belongs to company
    const event = await this.findById(id, companyId);
    if (!event) {
      throw new Error('Calendar event not found or does not belong to company');
    }    // Update the calendar event
    const updatedEvent = await prisma.calendarEvent.update({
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
  static async delete(id: number, companyId: number): Promise<CalendarEvent> {
    // First verify event exists and belongs to company
    const event = await this.findById(id, companyId);
    if (!event) {
      throw new Error('Calendar event not found or does not belong to company');
    }

    return prisma.calendarEvent.delete({
      where: { id }
    });
  }
  /**
   * Syncs a job's schedule with its calendar event
   * This is called when a calendar event is dragged to update the job's schedule
   */
  static async syncJobWithCalendarEvent(
    jobId: number,
    startTime?: Date,
    endTime?: Date
  ): Promise<void> {
    if (!startTime && !endTime) {
      return; // Nothing to update
    }

    try {
      // Get the job to find its company ID and current status
      const job = await prisma.job.findUnique({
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
      const updateData: { scheduledAt?: Date; endTime?: Date } = {};
      if (startTime) updateData.scheduledAt = startTime;
      if (endTime) updateData.endTime = endTime;

      // If job is unscheduled, mark it as scheduled
      if (job.status === 'Unscheduled') {
        console.log(`Job #${jobId} was unscheduled, marking as scheduled`);
        Object.assign(updateData, { status: 'Scheduled' });
      }

      await prisma.job.update({
        where: { id: jobId },
        data: updateData
      });

      console.log(`Successfully synced job #${jobId} schedule with calendar event`, updateData);
    } catch (error) {
      console.error(`Failed to sync job #${jobId} with calendar event:`, error);
      throw error; // Re-throw to allow controller to handle the error
    }
  }
}
