import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';
import { APIError, BaseResponse, PaginatedResponse, APIResponse } from './apiTypes';
import { isTokenValid, decodeToken } from './jwt';
import { toastService, getErrorMessage, getSuccessMessage } from './toast';
import { CreatePaymentDTO, Payment } from '../types/payment';

const getDefaultSuccessMessage = (method: string, url?: string): string => {
  const resourceType = url?.split('/').pop() || 'Resource';
  const resourceName = resourceType.charAt(0).toUpperCase() + resourceType.slice(1);
  
  switch (method) {
    case 'post':
      return `${resourceName} created successfully`;
    case 'put':
      return `${resourceName} updated successfully`;
    case 'delete':
      return `${resourceName} deleted successfully`;
    default:
      return 'Operation completed successfully';
  }
};

// Vite uses import.meta.env for environment variables
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Define custom events for auth state
export const AUTH_EVENTS = {
  tokenExpired: new Event('auth:tokenExpired'),
  sessionExpired: new Event('auth:sessionExpired'),
  unauthorized: new Event('auth:unauthorized'),
};

// Create API instance
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: false,
  timeout: 10000, // 10 second timeout
});

// Request interceptor
api.interceptors.request.use(
  (config: AxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    const url = config.url?.toLowerCase();
    
    // Debug: Print token and decoded value
    if (token) {
      try {
        const decoded = decodeToken(token);
        console.debug('API Request Token:', token);
        console.debug('API Request Decoded Token:', decoded);
      } catch (e) {
        console.warn('Failed to decode token for debug:', e);
      }
    } else {
      console.debug('API Request: No token in localStorage');
    }
    
    // Define public routes that don't require authentication
    const publicRoutes = [
      '/auth/login',
      '/auth/register',
      '/auth/forgot-password',
      '/auth/reset-password'
    ];
    
    const isPublicRoute = url && publicRoutes.some(route => url.includes(route));
    
    if (!isPublicRoute) {    // Check token validity
      if (!token || !isTokenValid(token)) {
        // Remove invalid token and user data
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        // Add flag for suppressing toasts for job updates
        if (config.url?.includes('/jobs/')) {
          config.headers = config.headers || {};
          config.headers['X-Suppress-Toast'] = 'true';
        }
        
        // Dispatch token expired event
        window.dispatchEvent(AUTH_EVENTS.tokenExpired);
        
        // Only redirect if not already on login page
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login?expired=true';
          return Promise.reject(new Error('Authentication required'));
        }      } else {
        // Add valid token to headers
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
        
        try {
          // Verify company context
          const decoded = decodeToken(token);
          if (decoded && !decoded.companyId) {
            throw new Error('Missing company context in token');
          }
          
          // Add logging for payments and job financials
          if (url && (url.includes('/payments') || url.includes('/job/') || url.includes('/financials'))) {
            console.log(`API Request to ${url} - Token payload:`, {
              userId: decoded?.userId,
              companyId: decoded?.companyId,
              exp: decoded?.exp ? new Date(decoded.exp * 1000).toISOString() : 'unknown'
            });
          }
        } catch (e) {
          console.error('Token validation error:', e);
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login?expired=true';
            return Promise.reject(new Error('Invalid authentication token'));
          }
        }
      }
    } else if (!isPublicRoute) {
      // Only log warning for non-public routes that require auth
      console.warn('Making API call without authentication token:', {
        method: config.method?.toUpperCase(),
        url: config.url
      });
    }
    
    // Add request timestamp for tracking request duration
    (config as any).metadata = { startTime: new Date() };
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response: AxiosResponse) => {    const requestDuration = new Date().getTime() - ((response.config as any).metadata?.startTime?.getTime() || 0);
    const url = response.config.url;
    const method = response.config.method?.toUpperCase();
    const status = response.status;
    
    // Log all API requests
    console.debug(`API ${method} ${url} - ${status} (${requestDuration}ms)`, {
      method,
      url,
      status,
      data: response.data
    });    // Check for toast suppression header and custom messages
    const suppressToast = response.config?.headers?.['X-Suppress-Toast'] === 'true';
    const hasCustomMessage = response.config?.headers?.['X-Success-Message'] || response.data?.message;
    const methodLower = (method || '').toLowerCase();
    
    // Only show generic success toast if:
    // 1. Toast is not suppressed
    // 2. No custom message exists
    // 3. Method is POST, PUT, or DELETE
    if (!suppressToast && !hasCustomMessage && methodLower && ['post', 'put', 'delete'].includes(methodLower)) {
      const successMessage = getSuccessMessage(response.data, getDefaultSuccessMessage(method || '', response.config.url));
      toastService.success(successMessage, {
        position: "top-center"
      });
    }
    
    return response;
  },
  (error: AxiosError) => {    if (error.response && error.response.status === 401) {
      // Debug: Print request headers and decoded token for 401 errors
      if (error.config && error.config.headers) {
        console.error('401 Error - Request Headers:', error.config.headers);
        const token = localStorage.getItem('token');
        if (token) {
          try {
            const decoded = decodeToken(token);
            console.error('401 Error - Token payload:', decoded);
            // If token is valid but we got 401, it might be a company mismatch
            if (error.config.url?.includes('/tax-rates/')) {
              console.error('401 Error on tax rate request - This might be a company ID mismatch');
            }
          } catch (e) {
            console.error('401 Error - Failed to decode token:', e);
          }
        }
      } else {
        console.error('401 Error - No request headers found');
      }
    }

    if (!error.response) {
      // Network error or timeout
      const message = 'Network error or server is unreachable. Please try again later.';
      toastService.error(message);
      console.error('Network error or timeout:', error.message);
      return Promise.reject(new APIError(error));
    }    const { status, data } = error.response;
    const errorMessage = getErrorMessage(error);
    const url = error.config.url;
    const method = error.config.method?.toUpperCase();
      switch (status) {
      case 401:
        // Token expired or invalid
        console.error('============= 401 ERROR DETAILS =============');
        console.error(`API ${method} ${url} returned 401 Unauthorized`);
        console.error('Response data:', data);
        console.error('Request headers:', error.config.headers);
          // Check if this is specifically a tax rates endpoint
        // We'll handle this more carefully to avoid disconnecting the user unnecessarily
        const isTaxRatesEndpoint = url?.includes('/tax-rates');
        
        // Check if this is marked as a non-critical API call
        // Some components like JobItemsTab mark their calls as non-critical to prevent disconnection
        const isCriticalApiCall = error.config.headers?.['X-Critical-API-Call'] !== 'false';
        
        // Check token in localStorage
        const token = localStorage.getItem('token');
        if (token) {
          try {
            const decodedToken = decodeToken(token);
            console.error('Token from localStorage:', {
              valid: isTokenValid(token),
              decoded: decodedToken,
              expires: decodedToken?.exp ? new Date(decodedToken.exp * 1000).toISOString() : 'unknown',
              endpoint: url,
              isCriticalApiCall
            });
            
            // Only proceed with token removal if:
            // 1. The token is definitely invalid OR
            // 2. This is a critical API call AND not the tax-rates endpoint which seems to have specific issues
            if (!isTokenValid(token)) {
              console.error('Token is invalid - Removing from localStorage');
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              
              // Only redirect if not already on login page
              if (!window.location.pathname.includes('/login')) {
                window.location.href = '/login?expired=true';
              }
            } else if (!isCriticalApiCall || isTaxRatesEndpoint) {
              // For non-critical endpoints or tax rates endpoint specifically, 
              // if token appears valid, just log an error but don't disconnect the user
              console.error('API call failed with 401 despite valid token - might be a server-side issue');
              toastService.error('Could not load data - Server error');
            } else {
              // For other critical endpoints, with a seemingly valid token but 401 response
              // This could be a server-side JWT verification issue
              console.error('Valid token rejected by server - possible JWT secret mismatch');
              toastService.error('Authentication error. Please try refreshing the page.');
              
              // Don't immediately disconnect the user for a single API failure
              // if the token appears valid from the client perspective
            }
          } catch (e) {
            console.error('Failed to decode token:', e);
          }
        } else {
          console.error('No token found in localStorage');
          
          // If not already on login page, redirect
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login?expired=true';
          }
        }
        console.error('=============================================');
        break;
      
      case 403:
        // Forbidden - user doesn't have required permissions
        toastService.error('You don\'t have permission to perform this action');
        console.warn('Access forbidden:', error.response.data);
        break;
        case 404:
        // Resource not found
        toastService.error(errorMessage || 'The requested resource was not found');
        console.warn('Resource not found:', error.response.data);
        break;
          case 400:        // Bad Request - likely validation error
        let validationErrorDetail = 'Invalid data submitted';
        if (error.response.data?.errors && Array.isArray(error.response.data.errors)) {
          validationErrorDetail = error.response.data.errors.map((e: any) => e.msg || e.message || e.param).join(', ');
        }
        
        console.warn('Validation error (400):', error.response.data);
        const suppressToast = error.config?.headers?.['X-Suppress-Toast'] === 'true';
        
        if (!suppressToast) {
          toastService.error(errorMessage || validationErrorDetail || 'Form validation failed');
        }
        
        // Return a custom error with the validation errors
        return Promise.reject(new APIError(error, error.response.data?.errors || []));
        
      case 422:
        // Validation error
        let errorDetail = 'Validation failed';
        if (error.response.data?.errors && Array.isArray(error.response.data.errors)) {
          errorDetail = error.response.data.errors.map((e: any) => e.msg || e.message).join(', ');
        }
        
        console.warn('Validation error:', error.response.data);
        toastService.error(errorMessage || errorDetail || 'Form validation failed');
        
        // Return a custom error with the validation errors
        return Promise.reject(new APIError(error, error.response.data?.errors || []));
      
      case 429:
        // Rate limit exceeded
        console.warn('Rate limit exceeded:', error.response.data);
        break;
        case 500:
      case 502:
      case 503:
      case 504:
        // Server errors
        console.error('Server error:', error.response.data);
        if (!error.config?.headers?.['X-Suppress-Toast']) {
          toastService.error('Server error occurred. Please try again.');
        }
        break;
      
      default:
        console.error('API error:', error.response.data);
    }

    return Promise.reject(new APIError(error));
  }
);

// Function to handle request retries
export const withRetry = async <T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  delayMs = 1000
): Promise<T> => {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxRetries) {
        break;
      }
      
      // Only retry on network errors or 5xx server errors
      if (error instanceof APIError && error.status && error.status < 500) {
        throw error;
      }
      
      // Exponential backoff
      await new Promise(resolve => 
        setTimeout(resolve, delayMs * Math.pow(2, attempt - 1))
      );
    }
  }
  
  throw lastError;
};

// Generic request wrapper with error handling
export const request = async <T>(
  config: AxiosRequestConfig
): Promise<BaseResponse<T>> => {
  try {
    const response = await api.request<BaseResponse<T>>(config);
    return response.data;
  } catch (error) {
    throw error instanceof APIError ? error : new APIError(error as AxiosError);
  }
};

// Example of a paginated request wrapper
export const paginatedRequest = async <T>(
  config: AxiosRequestConfig
): Promise<PaginatedResponse<T>> => {
  try {
    const response = await api.request<PaginatedResponse<T>>(config);
    return response.data;
  } catch (error) {
    throw error instanceof APIError ? error : new APIError(error as AxiosError);
  }
};

// Invoice API utilities
export const invoiceAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/invoices');
      return response;
    } catch (error) {
      console.error('Error fetching invoices:', error);
      throw error;
    }
  },
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/invoices/${id}`);
      return response;
    } catch (error) {
      console.error('Error deleting invoice:', error);
      throw error;
    }
  },
  update: async (id: number, data: any) => {
    try {
      const response = await api.put(`/invoices/${id}`, data);
      return response;
    } catch (error) {
      console.error('Error updating invoice:', error);
      throw error;
    }
  },
  getById: async (id: number) => {
    try {
      const response = await api.get(`/invoices/${id}`);
      return response;
    } catch (error) {
      console.error('Error fetching invoice:', error);
      throw error;
    }
  }
};

// Pricebook API utilities
export const pricebookAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/pricebook');
      return response;
    } catch (error) {
      console.error('Error fetching pricebook items:', error);
      throw error;
    }
  },
  getMetadata: async () => {
    try {
      const response = await api.get('/pricebook/metadata');
      return response;
    } catch (error) {
      console.error('Error fetching pricebook metadata:', error);
      throw error;
    }
  },
  create: async (data: any) => {
    try {
      const response = await api.post('/pricebook', data);
      return response;
    } catch (error) {
      console.error('Error creating pricebook item:', error);
      throw error;
    }
  },
  update: async (id: number, data: any) => {
    try {
      const response = await api.put(`/pricebook/${id}`, data);
      return response;
    } catch (error) {
      console.error('Error updating pricebook item:', error);
      throw error;
    }
  },
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/pricebook/${id}`);
      return response;
    } catch (error) {
      console.error('Error deleting pricebook item:', error);
      throw error;
    }
  }
};

// Client API utilities
export const clientAPI = {
  getById: async (id: string) => {
    try {
      const response = await api.get(`/clients/${id}`);
      return response;
    } catch (error) {
      console.error('Error fetching client:', error);
      throw error;
    }
  },  getByClientNumber: async (clientNumber: string) => {
    try {
      const response = await api.get(`/clients/number/${clientNumber}`);
      return response;
    } catch (error) {
      console.error('Error fetching client by client number:', error);
      throw error;
    }
  },
  delete: async (id: string) => {
    try {
      const response = await api.delete(`/clients/${id}`);
      return response;
    } catch (error) {
      console.error('Error deleting client:', error);
      throw error;
    }
  },
  update: async (id: string, data: any) => {
    try {
      const response = await api.put(`/clients/${id}`, data);
      return response;
    } catch (error) {
      console.error('Error updating client:', error);
      throw error;
    }
  },
};

// User API utilities
export const userAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/users');
      return response;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },
  getById: async (userId: string | number) => {
    try {
      const response = await api.get(`/users/${userId}`);
      return response;
    } catch (error) {
      console.error(`Error fetching user with ID ${userId}:`, error);
      throw error;
    }
  },
  invite: async (data: { email: string; name: string; role: string }) => {
    try {
      const response = await api.post('/users/invite', data);
      return response;
    } catch (error) {
      console.error('Error inviting user:', error);
      throw error;
    }
  },
  toggleStatus: async (userId: number, activate: boolean) => {
    try {
      const response = await api.put(`/users/${userId}/status`, { active: activate });
      return response;
    } catch (error) {
      console.error('Error updating user status:', error);
      throw error;
    }
  },
  updateUser: async (userId: string | number, userData: any) => {
    try {
      const response = await api.put(`/users/${userId}`, userData);
      return response;
    } catch (error) {
      console.error(`Error updating user with ID ${userId}:`, error);
      throw error;
    }
  },
};

// Helper function to determine invoice status
export const getStatusText = (balance: number, total: number): 'Paid' | 'Pending' | 'Overdue' => {
  if (balance <= 0) return 'Paid';
  if (balance === total) return 'Pending';
  return 'Overdue';
};

// Calendar API utilities
export const calendarAPI = {
  getEvents: async (userId?: number) => {
    try {
      const url = userId ? `/calendar?userId=${userId}` : '/calendar';
      console.log('Fetching calendar events from URL:', url);
      const response = await api.get(url);
      console.log('Calendar API response status:', response.status);
      console.log('Calendar API data length:', response.data.length);
      return response;
    } catch (error) {
      console.error('Error fetching calendar events:', error);
      throw error;
    }
  },  createEvent: async (data: any) => {
    try {
      const response = await api.post('/calendar', data, {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      });
      return response;
    } catch (error) {
      console.error('Error creating calendar event:', error);
      throw error;
    }
  },updateEvent: async (id: number, data: any) => {
    try {
      console.log('Updating calendar event:', id, data);
      const response = await api.put(`/calendar/${id}`, data, {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      });
      return response;
    } catch (error) {
      console.error('Error updating calendar event:', error);
      throw error;
    }
  },  deleteEvent: async (id: number) => {
    try {
      const response = await api.delete(`/calendar/${id}`, {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      });
      return response;
    } catch (error) {
      console.error('Error deleting calendar event:', error);
      throw error;
    }
  },
};

// Lead API utilities
export const leadAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/leads');
      return response;
    } catch (error) {
      console.error('Error fetching leads:', error);
      throw error;
    }
  },
  create: async (data: any) => {
    try {
      const response = await api.post('/leads', data);
      return response;
    } catch (error) {
      console.error('Error creating lead:', error);
      throw error;
    }
  },
  update: async (id: number, data: any) => {
    try {
      const response = await api.put(`/leads/${id}`, data);
      return response;
    } catch (error) {
      console.error('Error updating lead:', error);
      throw error;
    }
  },
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/leads/${id}`);
      return response;
    } catch (error) {
      console.error('Error deleting lead:', error);
      throw error;
    }
  },
  convertToJob: async (id: number, data: any) => {
    try {
      const response = await api.post(`/leads/${id}/convert-to-job`, data);
      return response;
    } catch (error) {
      console.error('Error converting lead to job:', error);
      throw error;
    }
  }
};

// Estimate API utilities
export const estimateAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/estimates');
      return response;
    } catch (error) {
      console.error('Error fetching estimates:', error);
      throw error;
    }
  },
  create: async (data: any) => {
    try {
      const response = await api.post('/estimates', data);
      return response;
    } catch (error) {
      console.error('Error creating estimate:', error);
      throw error;
    }
  },
  update: async (id: number, data: any) => {
    try {
      const response = await api.put(`/estimates/${id}`, data);
      return response;
    } catch (error) {
      console.error('Error updating estimate:', error);
      throw error;
    }
  },
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/estimates/${id}`);
      return response;
    } catch (error) {
      console.error('Error deleting estimate:', error);
      throw error;
    }
  },
  getById: async (id: number) => {
    try {
      const response = await api.get(`/estimates/${id}`);
      return response;
    } catch (error) {
      console.error('Error fetching estimate:', error);
      throw error;
    }
  }
};

// Job API utilities
export const jobAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/jobs');
      return response;
    } catch (error) {
      console.error('Error fetching jobs:', error);
      throw error;
    }
  },
  create: async (data: any) => {
    try {
      const response = await api.post('/jobs', data);
      return response;
    } catch (error) {
      console.error('Error creating job:', error);
      throw error;
    }
  },
  update: async (id: number, data: any) => {
    try {
      const response = await api.put(`/jobs/${id}`, data);
      return response;
    } catch (error) {
      console.error('Error updating job:', error);
      throw error;
    }
  },
  updateByJobNumber: async (jobNumber: number, data: any) => {
    try {
      const response = await api.put(`/jobs/number/${jobNumber}`, data);
      return response;
    } catch (error) {
      console.error('Error updating job by job number:', error);
      throw error;
    }
  },
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/jobs/${id}`);
      return response;
    } catch (error) {
      console.error('Error deleting job:', error);
      throw error;
    }
  },
  deleteByJobNumber: async (jobNumber: number) => {
    try {
      const response = await api.delete(`/jobs/number/${jobNumber}`);
      return response;
    } catch (error) {
      console.error('Error deleting job by job number:', error);
      throw error;
    }
  },
  getById: async (id: number) => {
    try {
      const response = await api.get(`/jobs/${id}`);
      return response;
    } catch (error) {
      console.error('Error fetching job:', error);
      throw error;
    }
  },
  getByJobNumber: async (jobNumber: number) => {
    try {
      const response = await api.get(`/jobs/number/${jobNumber}`);
      return response;
    } catch (error) {
      console.error('Error fetching job by job number:', error);
      throw error;
    }
  }
};

// JobItem API utilities
export const jobItemAPI = {
  getByJobId: async (jobId: number) => {
    try {
      const response = await api.get(`/jobs/${jobId}/items`);
      return response;
    } catch (error) {
      console.error('Error fetching job items:', error);
      throw error;
    }
  },
  getByJobNumber: async (jobNumber: number) => {
    try {
      const response = await api.get(`/jobs/number/${jobNumber}/items`);
      return response;
    } catch (error) {
      console.error('Error fetching job items by job number:', error);
      throw error;
    }
  },
  create: async (jobId: number, data: any) => {
    try {
      const response = await api.post(`/jobs/${jobId}/items`, data);
      return response;
    } catch (error) {
      console.error('Error creating job item:', error);
      throw error;
    }
  },
  createByJobNumber: async (jobNumber: number, data: any) => {
    try {
      const response = await api.post(`/jobs/number/${jobNumber}/items`, data);
      return response;
    } catch (error) {
      console.error('Error creating job item by job number:', error);
      throw error;
    }
  },
  update: async (jobId: number, itemId: number, data: any) => {
    try {
      const response = await api.put(`/jobs/${jobId}/items/${itemId}`, data);
      return response;
    } catch (error) {
      console.error('Error updating job item:', error);
      throw error;
    }
  },
  delete: async (jobId: number, itemId: number) => {
    try {
      const response = await api.delete(`/jobs/${jobId}/items/${itemId}`);
      return response;
    } catch (error) {
      console.error('Error deleting job item:', error);
      throw error;
    }
  }
};

// TaxRate API utilities
export const taxRateAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/tax-rates');
      return response;
    } catch (error) {
      console.error('Error fetching tax rates:', error);
      throw error;
    }
  },
  getById: async (id: number) => {
    try {
      const response = await api.get(`/tax-rates/${id}`);
      return response;
    } catch (error) {
      console.error('Error fetching tax rate:', error);
      throw error;
    }
  },
  create: async (data: any) => {
    try {
      const response = await api.post('/tax-rates', data);
      return response;
    } catch (error) {
      console.error('Error creating tax rate:', error);
      throw error;
    }
  },
  update: async (id: number, data: any) => {
    try {
      const response = await api.put(`/tax-rates/${id}`, data);
      return response;
    } catch (error) {
      console.error('Error updating tax rate:', error);
      throw error;
    }
  },
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/tax-rates/${id}`);
      return response;
    } catch (error) {
      console.error('Error deleting tax rate:', error);
      throw error;
    }
  }
};

const transformResponse = <T>(response: AxiosResponse): APIResponse<T> => ({
  status: 'success',
  data: response.data.data || response.data,
  message: response.data.message,
  suppressToast: response.config?.headers?.['X-Suppress-Toast'] === 'true'
});

export const paymentAPI = {
  getByJobId: async (jobId: number): Promise<APIResponse<Payment[]>> => {
    try {
      // Check authentication before making the request
      const token = localStorage.getItem('token');
      if (!token || !isTokenValid(token)) {
        console.error('Payment API - No valid token found');
        return Promise.reject(new Error('Authentication required to view payment information'));
      }
      
      const response = await api.get(`/payments/job/${jobId}`);
      return transformResponse<Payment[]>(response);
    } catch (error) {
      console.error('Payment API - Error fetching payments:', error);
      return Promise.reject(error instanceof APIError ? error : new APIError(error as AxiosError));
    }
  },
  
  create: async (data: CreatePaymentDTO): Promise<APIResponse<Payment>> => {
    try {
      const response = await api.post('/payments', data);
      return transformResponse<Payment>(response);
    } catch (error) {
      return Promise.reject(error instanceof APIError ? error : new APIError(error as AxiosError));
    }
  },
  
  update: async (id: number, data: Partial<CreatePaymentDTO>): Promise<APIResponse<Payment>> => {
    try {
      const response = await api.put(`/payments/${id}`, data);
      return transformResponse<Payment>(response);
    } catch (error) {
      return Promise.reject(error instanceof APIError ? error : new APIError(error as AxiosError));
    }
  },
  
  delete: async (id: number): Promise<APIResponse<void>> => {
    try {
      const response = await api.delete(`/payments/${id}`);
      return transformResponse<void>(response);
    } catch (error) {
      return Promise.reject(error instanceof APIError ? error : new APIError(error as AxiosError));
    }
  }
};

// Notification API utilities
export const notificationAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/notifications');
      return response;
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  },
  markAsRead: async (id: number) => {
    try {
      const response = await api.put(`/notifications/${id}/read`);
      return response;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  },
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/notifications/${id}`);
      return response;
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  }
};

// JobType API utilities
export const jobTypeAPI = {
  getAll: async () => {
    try {
      const response = await api.get('/job-types');
      return response;
    } catch (error) {
      console.error('Error fetching job types:', error);
      throw error;
    }
  },
  create: async (data: any) => {
    try {
      const response = await api.post('/job-types', data);
      return response;
    } catch (error) {
      console.error('Error creating job type:', error);
      throw error;
    }
  },
  update: async (id: number, data: any) => {
    try {
      const response = await api.put(`/job-types/${id}`, data);
      return response;
    } catch (error) {
      console.error('Error updating job type:', error);
      throw error;
    }
  },
  delete: async (id: number) => {
    try {
      const response = await api.delete(`/job-types/${id}`);
      return response;
    } catch (error) {
      console.error('Error deleting job type:', error);
      throw error;
    }  }
};

// Calendar Settings API utilities
export const calendarSettingsAPI = {
  getSettings: async () => {
    try {
      const response = await api.get('/calendar-settings');
      return response;
    } catch (error) {
      console.error('Error fetching calendar settings:', error);
      throw error;
    }
  },  updateSettings: async (data: any) => {
    try {
      const response = await api.put('/calendar-settings', data, {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      });
      return response;
    } catch (error) {
      console.error('Error updating calendar settings:', error);
      throw error;
    }
  }
};

export default api;
