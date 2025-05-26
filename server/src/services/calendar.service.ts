import { prisma } from '../config/prisma';
import type { CalendarEvent } from '.prisma/client';

export class CalendarService {
  static async create(data: {
    title: string;
    startTime: Date;
    endTime: Date;
    userId?: number;
    companyId: number;
    jobId?: number;
  }): Promise<CalendarEvent> {
    return prisma.calendarEvent.create({
      data,
      include: {
        user: true,
        job: true
      }
    });
  }

  static async findAll(companyId: number, userId?: number): Promise<CalendarEvent[]> {
    return prisma.calendarEvent.findMany({
      where: {
        companyId,
        ...(userId ? { userId } : {})
      },
      include: {
        user: true,
        job: true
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
        job: true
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
    }

    return prisma.calendarEvent.update({
      where: { id },
      data,
      include: {
        user: true,
        job: true
      }
    });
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
}
