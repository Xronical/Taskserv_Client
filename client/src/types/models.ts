export interface Client {
  id: number;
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
  notes?: string;
  companyId: number;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Job {
  id: number;
  jobNumber: number; // Company-specific job number
  jobIdentifier?: string; // Alphanumeric job identifier
  title: string;
  description?: string;
  status: string;
  scheduledAt?: string;
  endTime?: string;
  clientId: number;
  companyId: number;
  jobTypeId?: number;
  userId?: number;
  estimateId?: number;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  jobReference?: string;
  source?: string;
  tags?: string[];
  
  // Job-specific location fields
  jobAddress?: string;
  jobUnit?: string;
  jobCity?: string;
  jobState?: string;
  jobZipCode?: string;
  jobCountry?: string;
  
  // Job-specific contact fields
  jobContactName?: string;
  jobContactPhone?: string;
  jobContactEmail?: string;
  
  // Financial fields
  subtotal?: number;
  tax?: number;
  total?: number;
  balance?: number;
  taxRateId?: number;
  
  // Relations
  client?: Client;
  jobType?: {
    id: number;
    name: string;
  };
  assignedUser?: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
  taxRate?: {
    id: number;
    name: string;
    rate: number;
  };
}

export interface EstimateItem {
  id: number;
  name: string;
  description?: string;
  quantity: number;
  price: number;
  tax: number;
  estimateId: number;
  pricebookItemId?: number;
}

export interface Estimate {
  id: number;
  title: string;
  description?: string;
  status: import('./estimate').EstimateStatus;
  clientId: number;
  companyId: number;
  subtotal: number;
  tax: number;
  total: number;
  termsAndConditions?: string;
  validUntil?: string;
  createdAt: string;
  updatedAt: string;
  client?: Client;
  items?: EstimateItem[];
  jobs?: Job[];
  creator?: {
    id: number;
    name: string;
    email: string;
  };
}
