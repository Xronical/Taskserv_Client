import type { CalendarEvent } from '.prisma/client';
export declare class CalendarService {
    static create(data: {
        title: string;
        startTime: Date;
        endTime: Date;
        userId?: number;
        companyId: number;
        jobId?: number;
    }): Promise<CalendarEvent>;
    static findAll(companyId: number, userId?: number): Promise<CalendarEvent[]>;
    static findById(id: number, companyId: number): Promise<CalendarEvent | null>;
    static update(id: number, companyId: number, data: {
        title?: string;
        startTime?: Date;
        endTime?: Date;
        userId?: number | null;
        jobId?: number | null;
    }): Promise<CalendarEvent>;
    static delete(id: number, companyId: number): Promise<CalendarEvent>;
    /**
     * Syncs a job's schedule with its calendar event
     * This is called when a calendar event is dragged to update the job's schedule
     */
    static syncJobWithCalendarEvent(jobId: number, startTime?: Date, endTime?: Date): Promise<void>;
}
