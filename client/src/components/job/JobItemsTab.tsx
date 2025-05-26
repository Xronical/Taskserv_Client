import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { api } from '../../utils/apiConfig';
import { Button } from '../Button';
import { CubeIcon } from '@heroicons/react/outline';
import AddItemModal from './AddItemModal';
import PricebookSelectModal from './PricebookSelectModal';
import TaxRateSelector from './TaxRateSelector';
import { useJobContext } from '../../context/JobContext';
import useJobFinancials from '../../hooks/useJobFinancials';
import { toast } from 'react-toastify';
import ItemsTable, { CommonItem, TaxRate as ItemTableTaxRate } from '../ItemsTable';
import { Invoice, InvoiceItem, JobItem as JobItemType } from '../../types/invoice';

interface JobItem extends JobItemType {
  description?: string;
  taxRateId?: number | null;
  pricebookItemId?: number;
}

interface TaxRate {
  id: number;
  name: string;
  rate: number;
  isDefault: boolean;
}

interface PricebookItem {
  name: string;
  price: number;
  cost: number;
  isTaxable: boolean;
  description?: string;
  category?: string;
  brand?: string;
  quantity?: number;
  discount?: number;
  taxAmount?: number;
}

interface JobItemsTabProps {
  jobId: number;
}

const JobItemsTab: React.FC<JobItemsTabProps> = ({ jobId }) => {
  // State
  const [items, setItems] = useState<JobItem[]>([]);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [defaultTaxRate, setDefaultTaxRate] = useState<TaxRate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPricebookModal, setShowPricebookModal] = useState(false);

  // Context and hooks
  const { setJobTotal, setJobTax, setJobSubtotal, incrementJobTotalsVersion } = useJobContext();
  const { totals, refreshData: refreshJobFinancials } = useJobFinancials(jobId);

  // Update job context with latest totals
  useEffect(() => {
    const newTotal = totals.total;
    const newTax = totals.tax;
    const newSubtotal = totals.subtotal;
    
    setJobTotal(newTotal);
    setJobTax(newTax);
    setJobSubtotal(newSubtotal);
    incrementJobTotalsVersion();
  }, [totals, setJobTotal, setJobTax, setJobSubtotal, incrementJobTotalsVersion]);

  // Initial data fetch
  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [itemsResponse, jobResponse, taxRatesResponse] = await Promise.all([
          api.get(`/jobs/${jobId}/items`),
          api.get(`/jobs/${jobId}`),
          api.get('/tax-rates')
        ]);
        
        if (!isMounted) return;
        
        setItems(itemsResponse.data.data || []);
        setTaxRates(taxRatesResponse.data.data || []);
          const job = jobResponse.data.data;
        if (job?.taxRateId) {
          localStorage.setItem(`job_${jobId}_taxRateId`, job.taxRateId.toString());
          const matchingTaxRate = taxRatesResponse.data.data?.find((t: TaxRate) => t.id === job.taxRateId);
          if (matchingTaxRate) {
            setDefaultTaxRate(matchingTaxRate);
          }
        } else {
          // Check localStorage for a previously saved tax rate for this job
          const savedTaxRateId = localStorage.getItem(`job_${jobId}_taxRateId`);
          if (savedTaxRateId) {
            const matchingTaxRate = taxRatesResponse.data.data?.find((t: TaxRate) => t.id === parseInt(savedTaxRateId));
            if (matchingTaxRate) {
              setDefaultTaxRate(matchingTaxRate);
            }
          } else {
            // Use system default if no job-specific tax rate
            const defaultTaxRate = taxRatesResponse.data.data?.find((t: TaxRate) => t.isDefault);
            if (defaultTaxRate) {
              setDefaultTaxRate(defaultTaxRate);
            }
          }
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to load job data:', err);
          setError('Failed to load job data');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    
    fetchData();
    return () => { isMounted = false; };
  }, [jobId]);  // Handle tax rate change
  const handleTaxRateChange = useCallback(async (taxRate: TaxRate) => {
    try {
      if (defaultTaxRate?.id === taxRate.id) {
        return;
      }
      
      const config = {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      };

      // Update local storage and state first for immediate feedback
      localStorage.setItem(`job_${jobId}_taxRateId`, taxRate.id.toString());
      setDefaultTaxRate(taxRate);

      // Update all taxable items to use the new tax rate
      const updatedItems = await Promise.all(items.map(async (item) => {
        if (item.isTaxable) {
          const itemNetTotal = (item.price * item.quantity) - (item.discount || 0);
          const discountedTotal = itemNetTotal; // Net total after discounts
          const taxAmount = Number((discountedTotal * (taxRate.rate / 100)).toFixed(2));
          
          const updatedItem = {
            ...item,
            taxRateId: taxRate.id,
            taxAmount,
            netTotal: itemNetTotal,
            total: Number((itemNetTotal + taxAmount).toFixed(2))
          };
          
          await api.put(`/jobs/items/${item.id}`, updatedItem, config);
          return updatedItem;
        }
        return item;
      }));
      
      // Update items state with the new tax information
      setItems(updatedItems);

      // Update job tax rate
      await api.put(`/jobs/${jobId}`, {
        taxRateId: taxRate.id
      }, config);

      // Refresh financial data to update totals
      await refreshJobFinancials();

    } catch (error: any) {
      const errorMessage = error.response?.data.message || error.message || 'Failed to update tax rate';
      console.error('Failed to update tax rate:', error);
      setError(errorMessage);
    }
  }, [jobId, defaultTaxRate?.id, items, refreshJobFinancials]);// Item Actions
  const handleAddItem = useCallback(async (pricebookItem: PricebookItem) => {
    try {
      const config = {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      };

      // Get the effective tax rate - use job's default tax rate, then system default, then first available
      let effectiveTaxRate = defaultTaxRate;
      if (!effectiveTaxRate) {
        effectiveTaxRate = taxRates.find(rate => rate.isDefault) || taxRates[0];
      }

      // Determine if item should be taxable based on its own setting or fall back to true if we have a tax rate
      const isTaxable = typeof pricebookItem.isTaxable === 'boolean' ? pricebookItem.isTaxable : !!effectiveTaxRate;

      // Calculate amounts
      const itemSubtotal = pricebookItem.price * (pricebookItem.quantity || 1);
      const taxAmount = isTaxable && effectiveTaxRate ? itemSubtotal * (effectiveTaxRate.rate / 100) : 0;

      // Prepare the new item data
      const newItem = {
        name: pricebookItem.name,
        description: pricebookItem.description || '',
        quantity: pricebookItem.quantity || 1,
        price: pricebookItem.price,
        cost: pricebookItem.cost || 0,
        isTaxable: isTaxable,
        taxRateId: isTaxable && effectiveTaxRate ? effectiveTaxRate.id : null,
        discount: pricebookItem.discount || 0,
        netTotal: itemSubtotal,
        taxAmount: taxAmount,
        total: itemSubtotal + taxAmount
      };
      
      await api.post(`/jobs/${jobId}/items`, newItem, config);

      // Fetch the updated items list immediately after adding
      const itemsResponse = await api.get(`/jobs/${jobId}/items`);
      setItems(itemsResponse.data.data || []);

      // Refresh financials
      await refreshJobFinancials();
      
      setShowAddModal(false);
      setShowPricebookModal(false);
      
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to add item';
      setError(errorMessage);
      toast.error(errorMessage);
    }
  }, [jobId, refreshJobFinancials, defaultTaxRate, taxRates]);

  const handleDeleteItem = useCallback(async (itemId: number) => {
    try {
      const config = {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      };
        await api.delete(`/jobs/items/${itemId}`, config);
      
      // Fetch the updated items list
      const itemsResponse = await api.get(`/jobs/${jobId}/items`);
      setItems(itemsResponse.data.data || []);
      
      // Refresh financials
      await refreshJobFinancials();
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to delete item';
      setError(errorMessage);
      toast.error(errorMessage);
    }
  }, [jobId, refreshJobFinancials]);

  // Handle item field change
  const handleItemChange = useCallback(async (index: number, field: string, value: any) => {
    try {
      const updatedItems = [...items];
      const item = { ...updatedItems[index] };
      const itemId = item.id;
      
      if (!itemId) return;
      
      const config = {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      };

      let updateData;      if (field === 'taxRateId') {
        // When changing tax rate
        const effectiveTaxRate = taxRates.find(rate => rate.id === value);
        const itemSubtotal = Number((item.price * item.quantity - (item.discount || 0)).toFixed(2));
        const taxAmount = effectiveTaxRate && item.isTaxable ? 
          Number((itemSubtotal * (effectiveTaxRate.rate / 100)).toFixed(2)) : 0;
        
        updateData = {
          ...item,
          taxRateId: value || null,
          taxAmount: taxAmount,
          netTotal: itemSubtotal,
          total: Number((itemSubtotal + taxAmount).toFixed(2))
        };
      } else if (field === 'isTaxable') {
        // When changing taxable status
        const itemSubtotal = Number((item.price * item.quantity - (item.discount || 0)).toFixed(2));
        let taxAmount = 0;
        let effectiveTaxRateId = null;
        
        if (value) { // If making taxable
          // First try to use the existing tax rate if it exists
          if (item.taxRateId) {
            const taxRate = taxRates.find(rate => rate.id === item.taxRateId);
            if (taxRate) {
              taxAmount = Number((itemSubtotal * (taxRate.rate / 100)).toFixed(2));
              effectiveTaxRateId = taxRate.id;
            }
          }
          // If no existing tax rate, use default or fallback
          if (!effectiveTaxRateId) {
            const effectiveTaxRate = defaultTaxRate || taxRates.find(rate => rate.isDefault) || taxRates[0];
            if (effectiveTaxRate) {
              taxAmount = Number((itemSubtotal * (effectiveTaxRate.rate / 100)).toFixed(2));
              effectiveTaxRateId = effectiveTaxRate.id;
            }
          }
        }
        
        updateData = {
          ...item,
          isTaxable: value,
          taxRateId: effectiveTaxRateId,
          taxAmount: taxAmount,
          netTotal: itemSubtotal,
          total: Number((itemSubtotal + taxAmount).toFixed(2))
        };
      } else if (['price', 'quantity', 'discount'].includes(field)) {
        // When changing price, quantity, or discount, recalculate totals
        const newPrice = field === 'price' ? value : item.price;
        const newQuantity = field === 'quantity' ? value : item.quantity;
        const newDiscount = field === 'discount' ? value : (item.discount || 0);
        
        const itemSubtotal = Number((newPrice * newQuantity - newDiscount).toFixed(2));
        let taxAmount = 0;
        
        if (item.isTaxable && item.taxRateId) {
          const taxRate = taxRates.find(rate => rate.id === item.taxRateId);
          if (taxRate) {
            taxAmount = Number((itemSubtotal * (taxRate.rate / 100)).toFixed(2));
          }
        }
        
        updateData = {
          ...item,
          [field]: value,
          netTotal: itemSubtotal,
          taxAmount: taxAmount,
          total: Number((itemSubtotal + taxAmount).toFixed(2))
        };
      } else {
        updateData = {
          ...item,
          [field]: value
        };
      }

      // Update the item in the API
      await api.put(`/jobs/items/${itemId}`, updateData, config);
      
      // Fetch the updated items list immediately
      const itemsResponse = await api.get(`/jobs/${jobId}/items`);
      setItems(itemsResponse.data.data || []);
      
      // Refresh data to update totals
      await refreshJobFinancials();
      
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to update item';
      setError(errorMessage);
      toast.error(errorMessage);
    }
  }, [items, refreshJobFinancials, defaultTaxRate, taxRates, jobId]);

  // Convert JobItems to CommonItems for the shared table component
  const commonItems: CommonItem[] = useMemo(() => {
    return items.map(item => ({
      id: item.id,
      name: item.name,
      description: item.description || '',
      quantity: item.quantity,
      price: item.price,
      subtotal: item.quantity * item.price,
      total: (item.quantity * item.price) + (item.taxAmount || 0),
      isTaxable: item.isTaxable,
      taxRateId: item.isTaxable ? (item.taxRateId || defaultTaxRate?.id) : undefined
    }));
  }, [items, defaultTaxRate]);

  // Convert TaxRates to the format expected by ItemsTable
  const tableCompatibleTaxRates: ItemTableTaxRate[] = useMemo(() => {
    return taxRates.map(rate => ({
      id: rate.id,
      name: rate.name,
      rate: rate.rate,
      isDefault: rate.isDefault
    }));
  }, [taxRates]);

  // Handle add item button
  const handleAddItemButtonClick = () => {
    setShowAddModal(true);
  };

  // Handle remove item from the table
  const handleRemoveItemFromTable = (index: number) => {
    const item = items[index];
    if (item && item.id) {
      handleDeleteItem(item.id);
    }
  };

  // Render Component
  return (
    <div className="space-y-6 pb-24 max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-semibold text-gray-800">Job Items</h2>
            <p className="text-gray-500 mt-1">{items.length} items total</p>
          </div>
          <div className="flex gap-3">
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl 
                         transition-colors duration-200 flex items-center gap-2 px-4 py-2" 
              onClick={() => setShowPricebookModal(true)}
            >
              <CubeIcon className="w-5 h-5" />
              <span>Add from Pricebook</span>
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <div className="flex-shrink-0 text-red-400">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" />
            </svg>
          </div>
          <div className="flex-1 text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* Shared ItemsTable Component */}
      <ItemsTable
        items={commonItems}
        taxRates={tableCompatibleTaxRates}
        isLoading={isLoading}
        showTaxableColumn={true}
        onAddItem={handleAddItemButtonClick}
        onRemoveItem={handleRemoveItemFromTable}
        onItemChange={handleItemChange}
        emptyStateTitle="No Job Items"
        emptyStateMessage="Get started by adding a new job item."
        addItemButtonText="Add Job Item"
        hideSummary={true}
      />

      {/* Totals Section */}
      <div className="flex justify-end">
        <div className="bg-white rounded-xl shadow-sm p-6 w-96">
          <div className="space-y-4">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="font-medium">${totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center pt-4 border-t">
              <div className="flex items-center gap-3">
                <span className="text-gray-600">Tax Rate</span>                <div className="w-48">
                  <TaxRateSelector
                    taxRates={taxRates}
                    selectedTaxRate={defaultTaxRate}
                    onSelectTaxRate={handleTaxRateChange}
                  />
                </div>
              </div>
              <span className="font-medium">${totals.tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-4 border-t">
              <span className="text-lg font-semibold text-gray-900">Total</span>
              <span className="text-lg font-semibold text-gray-900">${totals.total.toFixed(2)}</span>
            </div>
            {totals.paidAmount > 0 && (
              <div className="flex justify-between pt-2">
                <span className="text-gray-700 font-medium">Paid</span>
                <span className="font-semibold text-green-600">${totals.paidAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t mt-2">
              <span className="text-gray-800 font-bold">Balance</span>
              <span className={`font-bold ${totals.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                ${totals.balance.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <AddItemModal 
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        initialData={{ 
          name: '', 
          quantity: 1,
          price: 0,
          cost: 0,
          isTaxable: true,
          discount: 0
        }}
        onSave={handleAddItem}
      />

      <PricebookSelectModal
        isOpen={showPricebookModal}
        onClose={() => setShowPricebookModal(false)}
        onSelectItem={handleAddItem}
        onCreateCustom={() => {
          setShowPricebookModal(false);
          setShowAddModal(true);
        }}
      />
    </div>
  );
};

export default JobItemsTab;
