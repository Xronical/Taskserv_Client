import { CalendarSettings, DaySettings } from '../types/calendarSettings';

/**
 * Utility functions for working with business hours and time slots
 */

/**
 * Convert time string (HH:MM) to minutes since midnight
 */
export const timeToMinutes = (timeStr: string): number => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

/**
 * Convert minutes since midnight to time string (HH:MM)
 */
export const minutesToTime = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
};

/**
 * Get the day of week key from a Date object
 */
export const getDayKey = (date: Date): string => {
  const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return dayNames[date.getDay()];
};

/**
 * Check if a specific time slot is within working hours for a given day
 */
export const isTimeSlotInWorkingHours = (
  timeSlot: Date,
  calendarSettings: CalendarSettings | null
): boolean => {
  if (!calendarSettings || !calendarSettings.daySettings) {
    return true; // Default to working hours if no settings
  }

  const dayKey = getDayKey(timeSlot);
  const daySettings: DaySettings = calendarSettings.daySettings[dayKey];

  if (!daySettings || !daySettings.working) {
    return false; // Non-working day
  }

  // Get the time portion of the slot
  const slotHours = timeSlot.getHours();
  const slotMinutes = timeSlot.getMinutes();
  const slotTimeInMinutes = slotHours * 60 + slotMinutes;

  // Convert working hours to minutes
  const workStartMinutes = timeToMinutes(daySettings.start);
  const workEndMinutes = timeToMinutes(daySettings.end);

  // Check if the time slot falls within working hours
  return slotTimeInMinutes >= workStartMinutes && slotTimeInMinutes < workEndMinutes;
};

/**
 * Check if non-working hours should be greyed out
 * This happens when visible hours are larger than working hours OR there are non-working days
 */
export const shouldGreyOutNonWorkingHours = (
  calendarSettings: CalendarSettings | null
): boolean => {
  if (!calendarSettings) {
    return false;
  }

  const { visibleHours, daySettings } = calendarSettings;
  
  if (!visibleHours || !daySettings) {
    return false;
  }

  // Convert visible hours to minutes
  const visibleStartMinutes = timeToMinutes(visibleHours.from);
  const visibleEndMinutes = timeToMinutes(visibleHours.to);
  
  // Check if there are any non-working days
  const hasNonWorkingDays = Object.values(daySettings).some(day => !day.working);
  if (hasNonWorkingDays) {
    return true;
  }
  
  // Check if any working day has hours that are smaller than visible hours
  for (const daySetting of Object.values(daySettings)) {
    if (daySetting.working) {
      const workStartMinutes = timeToMinutes(daySetting.start);
      const workEndMinutes = timeToMinutes(daySetting.end);
      
      // If visible hours extend beyond working hours, we should grey out
      if (visibleStartMinutes < workStartMinutes || visibleEndMinutes > workEndMinutes) {
        return true;
      }
    }
  }
  
  return false;
};

/**
 * Get all the time slots that should be greyed out for a specific day
 */
export const getNonWorkingTimeSlots = (
  date: Date,
  calendarSettings: CalendarSettings | null
): { startMinutes: number; endMinutes: number }[] => {
  if (!calendarSettings || !shouldGreyOutNonWorkingHours(calendarSettings)) {
    return [];
  }

  const dayKey = getDayKey(date);
  const daySettings: DaySettings = calendarSettings.daySettings[dayKey];
  const { visibleHours } = calendarSettings;

  const visibleStartMinutes = timeToMinutes(visibleHours.from);
  const visibleEndMinutes = timeToMinutes(visibleHours.to);

  if (!daySettings || !daySettings.working) {
    // Entire day is non-working
    return [{ startMinutes: visibleStartMinutes, endMinutes: visibleEndMinutes }];
  }

  const workStartMinutes = timeToMinutes(daySettings.start);
  const workEndMinutes = timeToMinutes(daySettings.end);

  const nonWorkingSlots: { startMinutes: number; endMinutes: number }[] = [];

  // Before working hours
  if (visibleStartMinutes < workStartMinutes) {
    nonWorkingSlots.push({
      startMinutes: visibleStartMinutes,
      endMinutes: Math.min(workStartMinutes, visibleEndMinutes)
    });
  }

  // After working hours
  if (visibleEndMinutes > workEndMinutes) {
    nonWorkingSlots.push({
      startMinutes: Math.max(workEndMinutes, visibleStartMinutes),
      endMinutes: visibleEndMinutes
    });
  }

  return nonWorkingSlots;
};
