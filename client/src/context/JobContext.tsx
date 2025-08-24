import React, { createContext, useState, useContext, useEffect } from 'react';
import { api } from '../utils/apiConfig';

interface JobItem {
  id: number;
  name: string;
  quantity: number;
  price: number;
  isTaxable: boolean;
  discount?: number;
}

interface JobContextType {
  jobTotal: number;
  jobTax: number;
  jobSubtotal: number;
  setJobTotal: (total: number) => void;
  setJobTax: (tax: number) => void;
  setJobSubtotal: (subtotal: number) => void;
  fetchJobTotal: (jobId: number) => Promise<void>;
}

const JobContext = createContext<JobContextType & { jobTotalsVersion: number; incrementJobTotalsVersion: () => void }>({
  jobTotal: 0,
  jobTax: 0,
  jobSubtotal: 0,
  setJobTotal: () => {},
  setJobTax: () => {},
  setJobSubtotal: () => {},
  fetchJobTotal: async () => {},
  jobTotalsVersion: 0,
  incrementJobTotalsVersion: () => {},
});

export const useJobContext = () => useContext(JobContext);

interface JobProviderProps {
  children: React.ReactNode;
}

export const JobProvider: React.FC<JobProviderProps & { jobId?: number }> = ({ children, jobId }) => {
  const [jobTotal, setJobTotal] = useState<number>(0);
  const [jobTax, setJobTax] = useState<number>(0);
  const [jobSubtotal, setJobSubtotal] = useState<number>(0);
  const [jobTotalsVersion, setJobTotalsVersion] = useState(0);
  const incrementJobTotalsVersion = () => setJobTotalsVersion(v => v + 1);

  const fetchJobTotal = async (id: number) => {
    try {
      // Try to get the job total from the items
      const response = await api.get(`/jobs/${id}/items`);
      const items: JobItem[] = response.data.data || [];
      
      // Get tax rate for this job
      const jobResponse = await api.get(`/jobs/${id}`);
      const job = jobResponse.data.data;
      let taxRate = 0;
      
      if (job?.taxRateId) {
        try {
          const taxRateResponse = await api.get(`/tax-rates/${job.taxRateId}`);
          taxRate = taxRateResponse.data.data?.rate || 0;
          console.log('JobContext - Tax rate loaded:', { taxRateId: job.taxRateId, rate: taxRate });
        } catch (error) {
          console.error('Error fetching tax rate:', error);
        }
      }

      // Calculate total the same way as JobItemsTab
      const subtotal = items.reduce((sum: number, item: JobItem) => sum + item.price * item.quantity, 0);
      const discount = items.reduce((sum: number, item: JobItem) => sum + (item.discount || 0), 0);
      const tax = items.reduce((sum: number, item: JobItem) => 
        sum + (item.isTaxable ? (item.price * item.quantity - (item.discount || 0)) * (taxRate / 100) : 0), 0);
      const total = subtotal - discount + tax;

      console.log('JobContext - Calculated totals:', {
        items: items.map((item: JobItem) => ({
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          discount: item.discount,
          isTaxable: item.isTaxable,
          lineTotal: item.price * item.quantity,
          lineTax: item.isTaxable ? (item.price * item.quantity - (item.discount || 0)) * (taxRate / 100) : 0
        })),
        subtotal,
        discount,
        tax,
        total,
        taxRate
      });
      
      setJobTotal(total);
      setJobTax(tax);
      setJobSubtotal(subtotal - discount);
      incrementJobTotalsVersion();
    } catch (error) {
      console.error('Error fetching job total:', error);
    }
  };

  // Fetch job totals on mount and when jobId changes
  useEffect(() => {
    if (jobId) {
      fetchJobTotal(jobId);
    }
  }, [jobId]);

  return (
    <JobContext.Provider
      value={{
        jobTotal,
        jobTax,
        jobSubtotal,
        setJobTotal,
        setJobTax,
        setJobSubtotal,
        fetchJobTotal,
        jobTotalsVersion,
        incrementJobTotalsVersion,
      }}
    >
      {children}
    </JobContext.Provider>
  );
};
