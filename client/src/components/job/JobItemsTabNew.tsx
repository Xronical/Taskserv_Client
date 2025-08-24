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
    setJobTotal(totals.total);
    setJobTax(totals.tax);
    setJobSubtotal(totals.subtotal);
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
  }, [jobId]);

  // Tax Rate Change Handler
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

      // Update job first
      await api.put(`/jobs/${jobId}`, {
        taxRateId: taxRate.id
      }, config);

      // Update local storage and state
      localStorage.setItem(`job_${jobId}_taxRateId`, taxRate.id.toString());
      setDefaultTaxRate(taxRate);

      // Refresh data to update totals
      await refreshJobFinancials();

    } catch (error: any) {
      const errorMessage = error.response?.data.message || error.message || 'Failed to update tax rate';
      console.error('Failed to update tax rate:', error);
      setError(errorMessage);
    }
  }, [jobId, defaultTaxRate, refreshJobFinancials]);

  // Item Actions
  const handleAddItem = useCallback(async (pricebookItem: PricebookItem) => {
    try {
      const config = {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      };

      const newItem = {
        name: pricebookItem.name,
        quantity: pricebookItem.quantity || 1,
        price: pricebookItem.price,
        cost: pricebookItem.cost,
        isTaxable: pricebookItem.isTaxable,
        discount: pricebookItem.discount || 0
      };
      
      await api.post(`/jobs/${jobId}/items`, newItem, config);
      await refreshJobFinancials();
      setShowAddModal(false);
      setShowPricebookModal(false);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to add item';
      setError(errorMessage);
      toast.error(errorMessage);
    }
  }, [jobId, refreshJobFinancials]);

  const handleDeleteItem = useCallback(async (itemId: number) => {
    try {
      const config = {
        headers: {
          'X-Suppress-Toast': 'true'
        }
      };
      
      await api.delete(`/jobs/items/${itemId}`, config);
      await refreshJobFinancials();
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to delete item';
      setError(errorMessage);
      toast.error(errorMessage);
    }
  }, [refreshJobFinancials]);

  // Convert JobItems to CommonItems for the shared table component
  const commonItems: CommonItem[] = useMemo(() => {
    return items.map(item => ({
      id: item.id,
      name: item.name,
      description: '',
      quantity: item.quantity,
      price: item.price,
      subtotal: item.quantity * item.price,
      total: (item.quantity * item.price) + (item.taxAmount || 0),
      isTaxable: item.isTaxable,
      taxRateId: defaultTaxRate?.id
    }));
  }, [items, defaultTaxRate]);

  // Handle add item button - opens the appropriate modal
  const handleAddItemButtonClick = () => {
    setShowAddModal(true);
  };

  // Handle remove item from the shared component
  const handleRemoveItemFromTable = (index: number) => {
    const item = items[index];
    if (item && item.id) {
      handleDeleteItem(item.id);
    }
  };

  // Handle item change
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

      // Update the item in the API
      await api.put(`/jobs/items/${itemId}`, {
        ...item,
        [field]: value
      }, config);
      
      // Refresh data to update totals
      await refreshJobFinancials();
      
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to update item';
      setError(errorMessage);
      toast.error(errorMessage);
    }
  }, [items, refreshJobFinancials]);

  // Convert TaxRates to the format expected by ItemsTable
  const tableCompatibleTaxRates: ItemTableTaxRate[] = useMemo(() => {
    return taxRates.map(rate => ({
      id: rate.id,
      name: rate.name,
      rate: rate.rate,
      isDefault: rate.isDefault
    }));
  }, [taxRates]);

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
      />

      {/* Totals Section */}
      <div className="flex justify-end">
        <div className="bg-white rounded-xl shadow-sm p-6 w-96">
          <div className="space-y-4">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="font-medium">${totals.subtotal.toFixed(2)}</span>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>Discount</span>
                <span className="font-medium text-red-600">-${totals.discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-center pt-4 border-t">
              <div className="flex items-center gap-3">
                <span className="text-gray-600">Tax Rate</span>
                <div className="w-48">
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
