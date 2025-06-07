import { Prisma } from '@prisma/client';
import type { CalendarSettings } from '@prisma/client';
import { prisma } from '../config/prisma';
import { BadRequestError, NotFoundError } from '../errors';

interface DaySettings {
  working: boolean;
  start: string;
  end: string;
}

interface VisibleHours {
  from: string;
  to: string;
}

interface CalendarSettingsInput {
  daySettings?: Record<string, DaySettings>;
  visibleHours?: VisibleHours;
  showDoneJobs?: boolean;
  colorBy?: string;
  scheduleFormat?: string;
}

export class CalendarSettingsService {
  /**
   * Get calendar settings for a company. If no settings exist, create default settings.
   */
  static async getForCompany(companyId: number): Promise<CalendarSettings> {
    if (!companyId) {
      throw new BadRequestError('Company ID is required');
    }

    // Try to find existing settings
    let settings = await prisma.calendarSettings.findUnique({
      where: { companyId },
    });

    // If no settings exist, create default settings
    if (!settings) {
      const defaultDaySettings = {
        mon: { working: true, start: '08:00', end: '17:00' },
        tue: { working: true, start: '08:00', end: '17:00' },
        wed: { working: true, start: '08:00', end: '17:00' },
        thu: { working: true, start: '08:00', end: '17:00' },
        fri: { working: true, start: '08:00', end: '17:00' },
        sat: { working: false, start: '08:00', end: '17:00' },
        sun: { working: false, start: '08:00', end: '17:00' }
      };

      const defaultVisibleHours = {
        from: '07:00',
        to: '19:00'
      };

      settings = await prisma.calendarSettings.create({
        data: {
          companyId,
          daySettings: defaultDaySettings,
          visibleHours: defaultVisibleHours,
          showDoneJobs: true,
          colorBy: 'Status',
          scheduleFormat: '{{client_name}} - {{job_type}}'
        }
      });
    }

    return settings;
  }

  /**
   * Update calendar settings for a company
   */
  static async update(companyId: number, data: CalendarSettingsInput): Promise<CalendarSettings> {
    if (!companyId) {
      throw new BadRequestError('Company ID is required');
    }

    // Check if settings exist
    const existingSettings = await prisma.calendarSettings.findUnique({
      where: { companyId },
    });

    if (!existingSettings) {
      // If no settings exist, create them first
      return this.getForCompany(companyId).then(() => 
        this.update(companyId, data)
      );
    }

    // Update only the fields that are provided
    const updateData: any = {};
    
    if (data.daySettings) updateData.daySettings = data.daySettings;
    if (data.visibleHours) updateData.visibleHours = data.visibleHours;
    if (data.showDoneJobs !== undefined) updateData.showDoneJobs = data.showDoneJobs;
    if (data.colorBy) updateData.colorBy = data.colorBy;
    if (data.scheduleFormat) updateData.scheduleFormat = data.scheduleFormat;

    // Update the settings
    return prisma.calendarSettings.update({
      where: { companyId },
      data: updateData
    });
  }
}
