import React from 'react';
import { TrashIcon, PencilIcon, PlusIcon } from '@heroicons/react/outline';
import { Button } from './Button';

// Common interface for both job items and invoice items
export interface CommonItem {
  id?: number;
  name: string;
  description?: string;
  quantity: number;
  price: number;
  subtotal?: number;
  total?: number;
  taxRateId?: number;
  isTaxable?: boolean;
  taxAmount?: number;
  discount?: number; // Add missing discount property
}

export interface TaxRate {
  id: number;
  name: string;
  rate: number;
  isDefault?: boolean;
}

interface ItemsTableProps {
  items: CommonItem[];
  taxRates?: TaxRate[];
  isLoading?: boolean;
  showTaxableColumn?: boolean;
  hideSummary?: boolean; // Add new prop to hide the summary section
  onAddItem: () => void;
  onRemoveItem: (index: number) => void;
  onItemChange: (index: number, field: string, value: any) => void;
  emptyStateTitle?: string;
  emptyStateMessage?: string;
  addItemButtonText?: string;
}

const ItemsTable: React.FC<ItemsTableProps> = ({
  items,
  taxRates = [],
  isLoading = false,
  showTaxableColumn = true,
  hideSummary = false,
  onAddItem,
  onRemoveItem,
  onItemChange,
  emptyStateTitle = 'No items',
  emptyStateMessage = 'Get started by adding a new item.',
  addItemButtonText = 'Add Item'
}) => {
  // Calculate subtotal for an item if not already calculated
  const getItemSubtotal = (item: CommonItem): number => {
    const subtotal = item.subtotal || item.quantity * item.price;
    return Number(subtotal.toFixed(2));
  };

  const getTotalTax = (): number => {
    return items.reduce((sum: number, item: CommonItem) => {
      if (item.isTaxable && item.taxRateId) {
        const rate = taxRates.find(r => r.id === item.taxRateId)?.rate || 0;
        const itemSubtotal = getItemSubtotal(item);
        const discountedTotal = itemSubtotal - (item.discount || 0);
        const taxAmount = discountedTotal * (rate / 100);
        return sum + Number(taxAmount.toFixed(2));
      }
      return sum;
    }, 0);
  };

  const getSubtotal = (): number => {
    return items.reduce((sum: number, item: CommonItem) => sum + getItemSubtotal(item), 0);
  };

  const getTotal = (): number => {
    return getSubtotal() + getTotalTax();
  };

  // Return JSX for the component
  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Item Details</th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Qty</th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Price</th>
              {showTaxableColumn && (
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">Taxable</th>
              )}
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Subtotal</th>
              <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan={showTaxableColumn ? 6 : 5} className="px-6 py-8">
                  <div className="flex justify-center items-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#FFD600]"></div>
                  </div>
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={showTaxableColumn ? 6 : 5} className="px-6 py-8">
                  <div className="text-center">
                    <h3 className="mt-2 text-sm font-medium text-gray-900">{emptyStateTitle}</h3>
                    <p className="mt-1 text-sm text-gray-500">{emptyStateMessage}</p>
                    <div className="mt-6">
                      <Button
                        className="bg-[#FFD600] hover:bg-[#FFE033] text-gray-800 rounded-xl px-4 py-2 
                                 transition-colors duration-200 inline-flex items-center gap-2"
                        onClick={onAddItem}
                      >
                        <PlusIcon className="w-5 h-5" />
                        <span>{addItemButtonText}</span>
                      </Button>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              items.map((item, index) => (
                <tr key={item.id || index} className="hover:bg-gray-50 transition-colors duration-150">
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="font-medium text-gray-900">
                      <input 
                        type="text" 
                        value={item.name} 
                        onChange={(e) => onItemChange(index, 'name', e.target.value)}
                        className="w-full border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                        placeholder="Item name"
                      />
                    </div>
                    <div className="mt-1">
                      <input 
                        type="text" 
                        value={item.description || ''} 
                        onChange={(e) => onItemChange(index, 'description', e.target.value)}
                        className="w-full border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                        placeholder="Description"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-600">
                    <input 
                      type="number" 
                      value={item.quantity} 
                      onChange={(e) => onItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                      className="w-20 text-right border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                      min="0"
                      step="0.01"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm text-gray-600">
                    <input 
                      type="number" 
                      value={item.price} 
                      onChange={(e) => onItemChange(index, 'price', parseFloat(e.target.value) || 0)}
                      className="w-24 text-right border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                      min="0"
                      step="0.01"
                    />
                  </td>
                  {showTaxableColumn && (
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                      <select
                        value={item.isTaxable ? 'yes' : 'no'}
                        onChange={e => onItemChange(index, 'isTaxable', e.target.value === 'yes')}
                        className="border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
                      >
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </td>
                  )}
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium text-gray-900">
                    ${getItemSubtotal(item).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <div className="flex justify-end gap-2">
                      <button
                        className="text-red-400 hover:text-red-500 p-1 rounded-lg 
                               hover:bg-red-50 transition-colors duration-150"
                        onClick={() => onRemoveItem(index)}
                      >
                        <TrashIcon className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* Add item button for when there are already items */}
      {!isLoading && items.length > 0 && (
        <div className="p-4 border-t border-gray-200">
          <Button
            className="bg-[#FFD600] hover:bg-[#FFE033] text-gray-800 rounded-xl px-4 py-2 
                     transition-colors duration-200 inline-flex items-center gap-2"
            onClick={onAddItem}
          >
            <PlusIcon className="w-5 h-5" />
            <span>{addItemButtonText}</span>
          </Button>
        </div>
      )}

      {/* Tax Rate selector and summary below the table */}
      {!hideSummary && showTaxableColumn && taxRates.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center md:justify-end gap-4 p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center gap-2">
            <span className="text-gray-600">Tax Rate</span>
            <select
              className="border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50"
              onChange={e => {
                const selectedTaxId = e.target.value ? parseInt(e.target.value) : undefined;
                items.forEach((item, idx) => {
                  if (item.isTaxable) {
                    onItemChange(idx, 'taxRateId', selectedTaxId);
                  }
                });
              }}
              value={(() => {
                // If all taxable items have the same taxRateId, show it; otherwise, blank
                const taxableItems = items.filter(i => i.isTaxable);
                if (taxableItems.length === 0) return '';
                const firstId = taxableItems[0].taxRateId;
                if (taxableItems.every(i => i.taxRateId === firstId)) return firstId || '';
                return '';
              })()}
            >
              <option value="">Select tax</option>
              {taxRates.map(rate => (
                <option key={rate.id} value={rate.id}>
                  {rate.name} ({rate.rate}% )
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {/* Totals summary */}
      {!hideSummary && items.length > 0 && (
        <div className="flex flex-col items-end gap-2 p-4">
          <div className="flex gap-8">
            <div className="text-gray-600">Subtotal</div>
            <div className="font-medium">${getSubtotal().toFixed(2)}</div>
          </div>
          {getTotalTax() > 0 && (
            <div className="flex gap-8">
              <div className="text-gray-600">Tax</div>
              <div className="font-medium">${getTotalTax().toFixed(2)}</div>
            </div>
          )}
          <div className="flex gap-8">
            <div className="text-gray-600">Total</div>
            <div className="font-bold">${getTotal().toFixed(2)}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ItemsTable;
