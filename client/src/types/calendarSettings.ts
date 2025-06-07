export interface DaySettings {
  working: boolean;
  start: string;
  end: string;
}

export interface VisibleHours {
  from: string;
  to: string;
}

export interface CalendarSettings {
  id: number;
  companyId: number;
  daySettings: Record<string, DaySettings>;
  visibleHours: VisibleHours;
  showDoneJobs: boolean;
  colorBy: string;
  scheduleFormat: string;
  createdAt: string;
  updatedAt: string;
}

export const DAYS_OF_WEEK = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' }
];

export const COLOR_BY_OPTIONS = [
  { value: 'Tech', label: 'Technician' },
  { value: 'JobType', label: 'Job Type' },
  { value: 'Status', label: 'Status' }
];

export const SCHEDULE_FORMAT_PLACEHOLDERS = [
  { key: 'job_id', label: 'Job ID', template: '{{job_id}}' },
  { key: 'client_name', label: 'Client Name', template: '{{client_name}}' },
  { key: 'first_name', label: 'First Name', template: '{{first_name}}' },
  { key: 'last_name', label: 'Last Name', template: '{{last_name}}' },
  { key: 'company_name', label: 'Company Name', template: '{{company_name}}' },
  { key: 'job_type', label: 'Job Type', template: '{{job_type}}' },
  { key: 'job_status', label: 'Job Status', template: '{{job_status}}' },
  { key: 'job_address', label: 'Job Address', template: '{{job_address}}' },
  { key: 'tech_name', label: 'Technician Name', template: '{{tech_name}}' }
];
