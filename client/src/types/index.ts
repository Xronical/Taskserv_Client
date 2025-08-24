// Base interface for entities with common fields
interface BaseEntity {
  id: number;
  createdAt: string;
  updatedAt: string;
  isActive?: boolean;
  isDeleted?: boolean;
  companyId?: number;
}

export type PaymentStatus = 'Pending' | 'Paid' | 'Overdue' | 'Cancelled';

// Job status as enum values
export const JOB_STATUS = {
  SUBMITTED: 'Submitted',
  IN_PROGRESS: 'InProgress',
  PENDING: 'Pending',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  WAITING_ON_PARTS: 'WaitingOnParts',
  AWAITING_APPROVAL: 'AwaitingApproval',
  UNSCHEDULED: 'Unscheduled'
} as const;

export type JobStatus = typeof JOB_STATUS[keyof typeof JOB_STATUS];

export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';

// User entity
export interface User extends BaseEntity {
  name: string;
  email: string;
  role: string;
  password?: string;
  active: boolean;
  trackLocation: boolean;
}

// JobType entity
export interface JobType extends BaseEntity {
  name: string;
  duration: number;
  displayOrder: number;
  description?: string;
}

// Attachment entity
export interface Attachment extends BaseEntity {
  fileUrl: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedBy?: string;
  jobId: number;
}

// Client entity
export interface Client extends BaseEntity {
  clientNumber: number; // Company-specific client number
  name: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  email?: string;
  phone?: string;
  address?: string;
  unit?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

// Job entity
export interface Job extends BaseEntity {
  jobNumber: number; // Company-specific job number
  jobIdentifier?: string; // Alphanumeric job identifier
  title: string;
  description?: string;
  status: JobStatus;
  clientId: number;
  priority: Priority;
  scheduledAt?: string;
  endTime?: string;
  jobTypeId?: number;
  userId?: number;
  estimateId?: number;
  jobReference?: string;
  source?: string;
  tags?: string[];
  taxRateId?: number;
  // Job-specific location and contact fields
  jobAddress?: string;
  jobUnit?: string;
  jobCity?: string;
  jobState?: string;
  jobZipCode?: string;
  jobCountry?: string;
  jobContactName?: string;
  jobContactPhone?: string;
  jobContactEmail?: string;
  // Financial fields
  subtotal?: number;
  tax?: number;
  total?: number;
  balance?: number;
  // Relations
  client?: Client;
  jobType?: JobType;
  assignedUser?: User;
  taxRate?: {
    id: number;
    name: string;
    rate: number;
  };
}

// Calendar event entity
export interface CalendarEvent extends BaseEntity {
  title: string;
  startTime: string;
  endTime: string;
  userId?: number;
  jobId?: number;
  user?: {
    id: number;
    name: string;
  };
  job?: {
    id: number;
    title: string;
  };
}

export enum LeadStatus {
  New = 'New',
  Contacted = 'Contacted',
  Qualified = 'Qualified',
  Proposal = 'Proposal',
  Negotiation = 'Negotiation',
  Converted = 'Converted',
  Lost = 'Lost'
}

export enum LeadSource {
  Website = 'Website',
  Referral = 'Referral',
  Advertisement = 'Advertisement',
  Social = 'Social',
  Email = 'Email',
  Phone = 'Phone',
  Other = 'Other'
}

export interface Lead extends BaseEntity {
  name: string;
  email?: string;
  phone?: string;
  status: LeadStatus;
  source: LeadSource;
  notes?: string;
  clientId?: number;
  jobs?: Job[];
  client?: Client;
  amount?: number;
  creator?: User;
}
