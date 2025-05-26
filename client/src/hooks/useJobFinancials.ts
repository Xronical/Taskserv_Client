import { useState, useEffect, useCallback } from 'react';
import { api } from '../utils/apiConfig';
import { useAuth } from './useAuth';
import { Payment } from '../types/payment';
import { isTokenValid } from '../utils/jwt';

interface JobItem {
  id: number;
  name: string;
  quantity: number;
  price: number;
  cost: number;
  isTaxable: boolean;
  discount?: number;
  netTotal: number;
  taxAmount: number;
  taxRateId?: number;
  taxRate?: {
    id: number;
    name: string;
    rate: number;
  };
}

interface JobTotals {
  subtotal: number;
  tax: number;
  total: number;
  balance: number;
  paidAmount: number;
  discount: number;
  taxRates: {
    [id: number]: number; // taxRateId -> rate mapping
  };
}

interface UseJobFinancialsResult {
  jobItems: JobItem[];
  payments: Payment[];
  totals: JobTotals;
  isLoading: boolean;
  error: string | null;
  recalculateJobTotals: () => Promise<JobTotals>;
  refreshData: () => Promise<void>;
}

/**
 * Hook for managing job financial calculations
 * 
 * This hook handles:
 * - Fetching job items and payments
 * - Calculating financial totals (subtotal, tax, balance)
 * - Providing a function to recalculate and update job totals
 */
const useJobFinancials = (jobId: number): UseJobFinancialsResult => {
  const [jobItems, setJobItems] = useState<JobItem[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);  const [totals, setTotals] = useState<JobTotals>({
    subtotal: 0,
    tax: 0,
    total: 0,
    balance: 0,
    paidAmount: 0,
    discount: 0,
    taxRates: {}
  });
  const { isAuthenticated } = useAuth();
  // Fetch job items and payments
  const fetchData = useCallback(async () => {
    if (!jobId) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      // Check authentication
      const token = localStorage.getItem('token');
      if (!token || !isTokenValid(token)) {
        console.error('useJobFinancials: Missing or invalid authentication token');
        setError('Please log in to view job financials');
        setIsLoading(false);
        return;
      }

      // Get saved tax rate ID
      const savedTaxRateId = localStorage.getItem(`job_${jobId}_taxRateId`);
      
      // First get the job details to know the tax rate
      const jobResponse = await api.get(`/jobs/${jobId}`);
      const jobData = jobResponse.data.data || {};
      
      // Prioritize the stored tax rate ID, fallback to job's tax rate
      let taxRateId = savedTaxRateId ? parseInt(savedTaxRateId) : jobData.taxRateId;
      let taxRateInfo = null;      if (taxRateId) {
        try {
          const taxRateResponse = await api.get(`/tax-rates/${taxRateId}`);
          taxRateInfo = taxRateResponse.data.data;
          console.log('Job tax rate loaded:', taxRateInfo);

          // Force update localStorage to ensure sync
          localStorage.setItem(`job_${jobId}_taxRateId`, taxRateId.toString());
        } catch (err) {
          console.error('Error loading tax rate:', err);
          
          // Try to use a stored tax rate in case of API error
          const savedRateId = localStorage.getItem(`job_${jobId}_taxRateId`);
          if (savedRateId) {
            try {
              const savedRateResponse = await api.get(`/tax-rates/${savedRateId}`);
              taxRateInfo = savedRateResponse.data.data;
              console.log('Using saved tax rate as fallback:', taxRateInfo);
            } catch (fallbackErr) {
              console.error('Failed to load saved tax rate:', fallbackErr);
            }
          }
        }
      }

      // Fetch job items
      const itemsResponse = await api.get(`/jobs/${jobId}/items`);
      const jobItemsData = itemsResponse.data.data || [];

      // Fetch payments
      const paymentsResponse = await api.get(`/payments/job/${jobId}`);
      const paymentsData = paymentsResponse.data.data || [];      console.log('Calculating financials with tax info:', {
        taxRateInfo,
        taxRateId,
        savedTaxRateId,
        jobTaxRateId: jobData.taxRateId
      });

      // Calculate totals
      const subtotal = jobItemsData.reduce((sum: number, item: JobItem) => {
        const itemSubtotal = item.price * item.quantity - (item.discount || 0);
        console.log(`Calculating subtotal for item ${item.name}:`, {
          price: item.price,
          quantity: item.quantity,
          discount: item.discount,
          subtotal: itemSubtotal
        });
        return sum + itemSubtotal;
      }, 0);

      // Carefully calculate tax using the most accurate available data
      const tax = jobItemsData.reduce((sum: number, item: JobItem) => {
        // Try to use item's stored tax amount first
        if (typeof item.taxAmount === 'number' && !isNaN(item.taxAmount)) {
          return sum + item.taxAmount;
        }

        // Otherwise calculate based on available tax rates
        if (!item.isTaxable) return sum;

        const itemTotal = item.price * item.quantity - (item.discount || 0);
        let taxRate = 0;

        // Try item's specific tax rate first
        if (item.taxRate?.rate) {
          taxRate = item.taxRate.rate;
        }
        // Then try job's tax rate
        else if (taxRateInfo?.rate) {
          taxRate = taxRateInfo.rate;
        }        const calculatedTax = itemTotal * (taxRate / 100);
        console.log(`Tax calculation for "${item.name}":`, {
          price: item.price,
          quantity: item.quantity,
          itemTotal,
          isTaxable: item.isTaxable,
          itemTaxRate: item.taxRate?.rate,
          jobTaxRate: taxRateInfo?.rate,
          effectiveTaxRate: taxRate,
          calculatedTax
        });

        return sum + calculatedTax;
      }, 0);

      const total = subtotal + tax;

      // Calculate amount paid from completed payments
      const paidAmount = paymentsData.reduce((sum: number, payment: Payment) => {
        if (payment.status === 'Completed') {
          return sum + (Number(payment.amount) || 0) + (Number(payment.tip) || 0);
        }
        return sum;
      }, 0);

      const balance = total - paidAmount;

      // Build tax rates map
      const taxRates: {[id: number]: number} = {};
      jobItemsData.forEach((item: JobItem) => {
        if (item.taxRateId && item.taxRate) {
          taxRates[item.taxRateId] = item.taxRate.rate;
        }
      });

      // Update all states
      setJobItems(jobItemsData);
      setPayments(paymentsData);      // Calculate total discounts
      const totalDiscount = jobItemsData.reduce((sum: number, item: JobItem) => {
        return sum + (item.discount || 0);
      }, 0);

      setTotals({
        subtotal,
        tax,
        total,
        balance,
        paidAmount,
        discount: totalDiscount,
        taxRates
      });

    } catch (err: any) {
      console.error('Error fetching job financial data:', err);
      setError(err.message || 'Failed to load job financial data');
      // Reset states
      setJobItems([]);
      setPayments([]);      setTotals({
        subtotal: 0,
        tax: 0,
        total: 0,
        balance: 0,
        paidAmount: 0,
        discount: 0,
        taxRates: {}
      });
    } finally {
      setIsLoading(false);
    }
  }, [jobId]);  // Effect to fetch data when jobId changes or authentication state changes
  useEffect(() => {
    fetchData();
    
    // Set up a listener for authentication events
    const handleAuthEvent = () => {
      const token = localStorage.getItem('token');
      if (token && isTokenValid(token)) {
        console.log('Auth event detected, refreshing job financials');
        setTimeout(() => fetchData(), 500);
      }
    };
    
    window.addEventListener('auth:tokenRefreshed', handleAuthEvent);
    
    return () => {
      window.removeEventListener('auth:tokenRefreshed', handleAuthEvent);
    };
  }, [jobId, fetchData, isAuthenticated]);

  // Function to recalculate job totals on the server
  const recalculateJobTotals = async () => {
    if (!jobId) return totals;
    
    try {
      const response = await api.post(`/jobs/${jobId}/recalculate-totals`);
      const updatedTotals = response.data.data;
      
      // Refresh data after recalculation
      await fetchData();
      
      return updatedTotals;
    } catch (err: any) {
      console.error('Error recalculating job totals:', err);
      throw new Error(err.message || 'Failed to recalculate job totals');
    }
  };

  return {
    jobItems,
    payments,
    totals,
    isLoading,
    error,
    recalculateJobTotals,
    refreshData: fetchData
  };
};

export default useJobFinancials;
