import React, { useEffect, useState } from 'react';
import { paymentAPI } from '../../utils/apiConfig';
import { Button } from '../Button';
import { PlusIcon, TrashIcon, XIcon } from '@heroicons/react/outline';
import useJobFinancials from '../../hooks/useJobFinancials';
import { Payment, PaymentMethod, PaymentStatus, CreatePaymentDTO } from '../../types/payment';

interface Job {
  id: number;
  clientId: number;
  client?: {
    id: number;
    name: string;
  };
}

interface PaymentsTabProps {
  jobId: number;
  job: Job;
}

const PaymentsTab: React.FC<PaymentsTabProps> = ({ jobId, job }) => {
  const [payments, setPayments] = useState<Payment[]>([]);  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [newPayment, setNewPayment] = useState<Omit<CreatePaymentDTO, 'clientId'>>({
    amount: 0,
    paymentMethod: PaymentMethod.Card,
    tip: 0
  });

  const defaultTotals = {
    subtotal: 0,
    tax: 0,
    total: 0,
    balance: 0,
    paidAmount: 0,
    taxRates: {}
  };
  const { 
    jobItems,
    payments: jobPayments, 
    totals = defaultTotals,
    isLoading: isLoadingFinancials,
    error: financialsError,
    refreshData: refreshJobFinancials
  } = useJobFinancials(jobId);

  // Update local payments state when job payments change
  useEffect(() => {
    setPayments(jobPayments || []);
  }, [jobPayments]);

  // Update loading state
  useEffect(() => {
    setIsLoading(isLoadingFinancials);
  }, [isLoadingFinancials]);
  // Refresh data when tax rate might have changed
  useEffect(() => {
    const checkTaxRate = async () => {
      const savedTaxRateId = localStorage.getItem(`job_${jobId}_taxRateId`);
      if (savedTaxRateId) {
        await refreshJobFinancials();
      }
    };
    checkTaxRate();
  }, [jobId, refreshJobFinancials]);

  // Update error state
  useEffect(() => {
    if (financialsError) {
      setError(financialsError);
      
      // If this is an authentication error, refresh the page to trigger login redirect
      if (financialsError.includes('Please log in')) {
        setTimeout(() => {
          window.location.href = '/login?returnUrl=' + encodeURIComponent(window.location.pathname);
        }, 2000);
      }
    }
  }, [financialsError]);
    // Log financial data when it changes
  useEffect(() => {
    console.log('Financial data updated:', {
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
      paidAmount: totals.paidAmount,
      balance: totals.balance,
      jobItems: jobItems.length,
      payments: payments.length,
      isLoading: isLoadingFinancials,
      taxableItems: jobItems.filter(item => item.isTaxable).length,
      itemsWithTaxRates: jobItems.filter(item => item.taxRate).length,
      taxRates: Object.entries(totals.taxRates).map(([id, rate]) => `${id}:${rate}%`)
    });
  }, [totals, jobItems, payments, isLoadingFinancials]);

  useEffect(() => {
    if (showAddModal && totals.total > 0) {
      setNewPayment(prev => ({ ...prev, amount: Number(totals.balance.toFixed(2)) }));
      setFormErrors({});
    }
  }, [showAddModal, totals.total, totals.balance]);

  const validateForm = (): boolean => {
    const errors: { [key: string]: string } = {};
    
    if (!newPayment.amount || newPayment.amount <= 0) {
      errors.amount = 'Payment amount is required and must be greater than zero';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
    const handleAddPayment = async () => {
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      // Format amount properly to ensure it's a valid number
      const formattedPayment = {
        ...newPayment,
        amount: Number(parseFloat(newPayment.amount.toString()).toFixed(2)), // Ensure proper number format
        tip: newPayment.tip ? Number(parseFloat(newPayment.tip.toString()).toFixed(2)) : 0, // Ensure proper number format
        jobId,
        clientId: job.clientId,
        status: PaymentStatus.Completed
      };

      console.log('Submitting payment:', formattedPayment);
      
      await paymentAPI.create(formattedPayment);
      
      setShowAddModal(false);
      setNewPayment({
        amount: 0,
        paymentMethod: PaymentMethod.Card,
        tip: 0
      });
      await refreshJobFinancials();
    } catch (err: any) {
      console.error('Error adding payment:', err);
      
      // Extract validation errors if available
      let errorMessage = 'Failed to add payment';
      if (err.errors && Array.isArray(err.errors) && err.errors.length > 0) {
        // Update form errors for field validation
        const errorsObj: { [key: string]: string } = {};
        
        err.errors.forEach((e: any) => {
          const field = e.param || 'amount'; // Default to amount if param is missing
          errorsObj[field] = e.msg || e.message || 'Invalid value';
        });
        
        setFormErrors(errorsObj);
        errorMessage = `Validation error: ${err.errors.map((e: any) => e.msg || e.message).join(', ')}`;
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePayment = async (id: number) => {
    if (!window.confirm('Delete this payment?')) return;
    try {
      await paymentAPI.delete(id);
      await refreshJobFinancials();
    } catch (err) {
      console.error('Error deleting payment:', err);
      setError('Failed to delete payment');
    }
  };

  return (
    <div className="space-y-6">      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Payments</h2>
        <div className="flex gap-2">
            <Button 
            className="bg-blue-100 hover:bg-blue-200 rounded-xl text-blue-800 flex items-center" 
            onClick={() => {
              console.log('Debug financials:', { 
                subtotal: totals.subtotal,
                tax: totals.tax,
                total: totals.total,
                balance: totals.balance,
                paidAmount: totals.paidAmount
              });
              refreshJobFinancials();
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </Button>
          <Button className="bg-[#FFD600] rounded-xl text-black flex items-center" onClick={() => setShowAddModal(true)}>
            <PlusIcon className="w-5 h-5 mr-1" /> Add Payment
          </Button>
        </div>
      </div>
      {error && <div className="bg-red-100 text-red-700 p-2 rounded">{error}</div>}
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-300 rounded-lg">
          <thead>
            <tr className="bg-gray-100 border-b border-gray-300">
              <th className="px-4 py-2 text-left">Type</th>
              <th className="px-4 py-2 text-right">Amount</th>
              <th className="px-4 py-2 text-right">Tip</th>
              <th className="px-4 py-2 text-right">Date</th>
              <th className="px-4 py-2 text-center">Status</th>
              <th className="px-4 py-2 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="text-center py-4">Loading...</td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-4">No payments found.</td></tr>
            ) : (
              payments.map(payment => (
                <tr key={payment.id} className="border-b border-gray-300">
                  <td className="px-4 py-2">{payment.paymentMethod}</td>
                  <td className="px-4 py-2 text-right">${payment.amount.toFixed(2)}</td>
                  <td className="px-4 py-2 text-right">{payment.tip ? `$${payment.tip.toFixed(2)}` : '-'}</td>
                  <td className="px-4 py-2 text-right">{new Date(payment.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-2 text-center">{payment.status}</td>
                  <td className="px-4 py-2 text-center">
                    <button onClick={() => handleDeletePayment(payment.id)} className="text-red-500 hover:text-red-700" title="Delete payment">
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>      {/* Totals Section */}
      <div className="flex justify-end mt-6">
        <div className="w-80 space-y-2 bg-gray-50 p-4 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-semibold text-center mb-2 border-b pb-2">Job Financials</h3>          <div className="flex justify-between">
            <span className="text-gray-700 font-medium">Subtotal:</span>
            <span className="font-semibold">${isNaN(totals.subtotal) ? '0.00' : totals.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between bg-blue-50 p-1 rounded mt-1 mb-1">
            <span className="text-gray-700 font-medium">Tax:</span>
            <span className="font-semibold">${isNaN(totals.tax) ? '0.00' : totals.tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between border-t pt-2">
            <span className="text-gray-700 font-semibold">Job Total:</span>
            <span className="font-bold">${isNaN(totals.total) ? '0.00' : totals.total.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-700 font-medium">Paid:</span>
            <span className="font-semibold text-green-600">${isNaN(totals.paidAmount) ? '0.00' : totals.paidAmount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between border-t pt-2 mt-2">
            <span className="text-gray-800 font-bold">Balance:</span>
            <span className={`font-bold ${totals.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
              ${isNaN(totals.balance) ? '0.00' : totals.balance.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
      {/* Add Payment Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Add Payment</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-500 hover:text-gray-700">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">              <div className="flex justify-between pb-2 border-b border-gray-200">
                <span className="font-semibold">Current Balance:</span>
                <span className={totals.balance > 0 ? 'text-red-600 font-bold' : 'text-green-600 font-bold'}>
                  ${totals.balance.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between pb-2 border-b border-gray-200">
                <span className="text-sm text-gray-600">Subtotal: ${totals.subtotal.toFixed(2)}</span>
                <span className="text-sm text-gray-600">Tax: ${totals.tax.toFixed(2)}</span>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Amount*</label>
                <input 
                  className={`w-full border ${(!newPayment.amount || newPayment.amount <= 0) ? 'border-red-500' : 'border-gray-300'} rounded p-2`}
                  type="number" 
                  min={0.01} 
                  step="0.01" 
                  placeholder="Amount" 
                  value={newPayment.amount || ''}
                  onChange={e => {
                    const value = e.target.value;
                    const amount = value ? parseFloat(value) : 0;
                    // Ensure we don't have more than 2 decimal places
                    const formattedAmount = Math.round(amount * 100) / 100;
                    setNewPayment({ ...newPayment, amount: formattedAmount });
                  }} 
                  required
                />
                {(!newPayment.amount || newPayment.amount <= 0) && (
                  <p className="text-red-500 text-xs mt-1">Payment amount is required and must be greater than zero</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method*</label>
                <select 
                  className="w-full border border-gray-300 rounded p-2" 
                  value={newPayment.paymentMethod} 
                  onChange={e => setNewPayment({ ...newPayment, paymentMethod: e.target.value as PaymentMethod })}
                  required
                >
                  {Object.values(PaymentMethod).map(method => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </div>              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tip (optional)</label>
                <input 
                  className="w-full border border-gray-300 rounded p-2" 
                  type="number" 
                  min={0} 
                  step="0.01" 
                  placeholder="Tip (optional)" 
                  value={newPayment.tip || ''}
                  onChange={e => {
                    const value = e.target.value;
                    const tip = value ? parseFloat(value) : 0;
                    // Ensure we don't have more than 2 decimal places
                    const formattedTip = Math.round(tip * 100) / 100;
                    setNewPayment({ ...newPayment, tip: formattedTip });
                  }} 
                />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button className="bg-gray-200 rounded-xl" onClick={() => setShowAddModal(false)}>Cancel</Button>
                <Button className="bg-[#FFD600] rounded-xl text-black" onClick={handleAddPayment} loading={isSubmitting}>Add</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentsTab;
