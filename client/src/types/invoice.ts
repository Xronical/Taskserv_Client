export interface Invoice {
  id: number;
  items: InvoiceItem[];
  jobId?: number;
  status: string;
}

export interface InvoiceItem {
  id?: number;
  name: string;
  description?: string;
  quantity: number;
  price: number;
  subtotal: number;
  total: number;
  taxRateId?: number;
  pricebookItemId?: number;
  isTaxable?: boolean;
  taxAmount?: number;
  discount?: number;
}

export interface JobItem {
  id: number;
  name: string;
  description?: string;
  quantity: number;
  price: number;
  cost: number;
  isTaxable: boolean;
  discount?: number;
  netTotal?: number;
  total?: number;
  taxAmount?: number;
  taxRateId?: number | null;
  pricebookItemId?: number;
}

export interface Job {
  id: number;
  title?: string;
  clientId: number;
  items?: JobItem[];
  status?: string;
  tax?: number;
  subtotal?: number;
  total?: number;
  taxRateId?: number;
  // Job-specific address fields
  jobAddress?: string;
  jobUnit?: string;
  jobCity?: string;
  jobState?: string;
  jobZipCode?: string;
  jobCountry?: string;
  // Client reference
  client?: Client;
}

export interface Client {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  unit?: string;
  country?: string;
}

export interface TaxRate {
  id: number;
  name: string;
  rate: number;
  isDefault: boolean;
}

export interface InvoiceTemplate {
  id: number;
  name: string;
  isDefault: boolean;
}
