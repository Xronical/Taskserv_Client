import { AxiosError } from 'axios';

// Error types
export class APIError extends Error {
  status: number;
  data: any;
  errors: any[];

  constructor(error: string | AxiosError, validationErrors: any[] = []) {
    if (typeof error === 'string') {
      super(error);
      this.status = 500;
      this.errors = validationErrors;
    } else {
      super(error.message);
      this.status = error.response?.status || 500;
      this.data = error.response?.data;
      this.errors = validationErrors.length > 0 
        ? validationErrors 
        : (error.response?.data?.errors || []);
    }
    this.name = 'APIError';
  }
}

// Base response type
export type BaseResponse<T = any> = {
  status: 'success' | 'error';
  data: T;
  message?: string;
  suppressToast?: boolean;
};

// Response with pagination
export interface PaginatedResponse<T = any> extends BaseResponse<T[]> {
  total: number;
  page: number;
  limit: number;
}

// General API response type
export type APIResponse<T = any> = BaseResponse<T>;

export interface CalendarEvent {
  id: number;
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
