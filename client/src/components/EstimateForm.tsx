import React, { useState, useEffect } from 'react';
import { Input } from './Input';
import { Button } from './Button';
import { api } from '../utils/apiConfig';
import { EstimateStatus } from '../types/estimate';

interface PricebookItem {
  id: number;
  name: string;
  description?: string | null;
  price: number;
}

interface LineItem {
  id?: number;
  name: string;
  description?: string | null;
  quantity: number;
  price: number;
  tax: number;
  pricebookItemId?: number | null;
}

export interface EstimateFormData {
  title: string;
  description: string;
  clientId: number;
  items: LineItem[];
  termsAndConditions: string;
  validUntil?: Date | null;
  total: number;
  status: EstimateStatus;
}

interface Client {
  id: number;
  name: string;
  email?: string;
}

interface EstimateFormProps {
  initialData?: EstimateFormData;
  onSubmit: (data: EstimateFormData) => Promise<void>;
  onCancel: () => void;
  isEditing?: boolean;
}

export const EstimateForm: React.FC<EstimateFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isEditing = false,
}) => {
  const [formData, setFormData] = useState<EstimateFormData>(
    initialData || {
      title: '',
      description: '',
      clientId: 0,
      items: [],
      termsAndConditions: '',
      validUntil: null,
      total: 0,
      status: EstimateStatus.DRAFT, // Set default status
    }
  );
  const [clients, setClients] = useState<Client[]>([]);
  const [pricebookItems, setPricebookItems] = useState<PricebookItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchClients();
    fetchPricebookItems();
  }, []);

  const fetchClients = async () => {
    try {
      const response = await api.get('/clients');
      setClients(response.data || []);
    } catch (err) {
      console.error('Error fetching clients:', err);
    }
  };

  const fetchPricebookItems = async () => {
    try {
      const response = await api.get('/estimates/pricebook');
      setPricebookItems(response.data || []);
    } catch (err) {
      console.error('Error fetching pricebook items:', err);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      validUntil: e.target.value ? new Date(e.target.value) : null,
    }));
  };

  const handleItemChange = (index: number, field: keyof LineItem, value: any) => {
    setFormData((prev) => {
      const newItems = [...prev.items];
      newItems[index] = {
        ...newItems[index],
        [field]: value,
      };

      // If selecting from pricebook, update price and description
      if (field === 'pricebookItemId' && value) {
        const pricebookItem = pricebookItems.find((item) => item.id === Number(value));
        if (pricebookItem) {
          newItems[index] = {
            ...newItems[index],
            name: pricebookItem.name,
            price: pricebookItem.price,
            description: pricebookItem.description || '',
          };
        }
      }

      return {
        ...prev,
        items: newItems,
      };
    });
  };

  const addLineItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          name: '',
          description: '',
          quantity: 1,
          price: 0,
          tax: 0,
          pricebookItemId: null,
        },
      ],
    }));
  };

  const removeLineItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const calculateSubtotal = () => {
    return formData.items.reduce((sum, item) => {
      return sum + item.price * item.quantity;
    }, 0);
  };

  const calculateTotalTax = () => {
    return formData.items.reduce((sum, item) => {
      return sum + (item.tax / 100) * item.price * item.quantity;
    }, 0);
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const tax = calculateTotalTax();
    return subtotal + tax;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit(formData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'An error occurred while saving the estimate'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 bg-red-100 text-red-700 rounded-md mb-4">{error}</div>
      )}

      {/* Basic Info */}
      <div className="grid grid-cols-1 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Title*
          </label>
          <Input
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            required
            placeholder="Enter estimate title"
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Enter description"
            className="w-full form-textarea rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            rows={3}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Client*
          </label>
          <select
            name="clientId"
            value={formData.clientId}
            onChange={handleInputChange}
            required
            className="w-full form-select rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select a client</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </div>

        {/* Line Items */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="block text-sm font-medium text-gray-700">Line Items*</label>
            <Button type="button" variant="secondary" size="sm" onClick={addLineItem}>
              + Add Item
            </Button>
          </div>

          <div className="space-y-4">
            {formData.items.map((item, index) => (
              <div
                key={index}
                className="grid grid-cols-12 gap-2 p-4 border rounded-md relative"
              >
                {/* Remove Item Button */}
                <button
                  type="button"
                  onClick={() => removeLineItem(index)}
                  className="absolute -right-2 -top-2 bg-red-100 text-red-600 rounded-full p-1 hover:bg-red-200"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>

                {/* Pricebook Selection */}
                <div className="col-span-12 mb-2">
                  <select
                    value={item.pricebookItemId || ''}
                    onChange={(e) =>
                      handleItemChange(index, 'pricebookItemId', Number(e.target.value) || null)
                    }
                    className="w-full form-select rounded-md border-gray-300 py-1 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select from pricebook (optional)</option>
                    {pricebookItems.map((pricebookItem) => (
                      <option key={pricebookItem.id} value={pricebookItem.id}>
                        {pricebookItem.name} - {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: 'USD',
                        }).format(pricebookItem.price)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Item Name */}
                <div className="col-span-6">
                  <Input
                    value={item.name}
                    onChange={(e) => handleItemChange(index, 'name', e.target.value)}
                    required
                    placeholder="Item name"
                    className="w-full text-sm"
                  />
                </div>

                {/* Quantity */}
                <div className="col-span-2">
                  <Input
                    type="number"
                    value={item.quantity}
                    onChange={(e) =>
                      handleItemChange(index, 'quantity', Math.max(1, Number(e.target.value)))
                    }
                    required
                    min="1"
                    placeholder="Qty"
                    className="w-full text-sm"
                  />
                </div>

                {/* Price */}
                <div className="col-span-2">
                  <Input
                    type="number"
                    value={item.price}
                    onChange={(e) =>
                      handleItemChange(index, 'price', Math.max(0, Number(e.target.value)))
                    }
                    required
                    min="0"
                    step="0.01"
                    placeholder="Price"
                    className="w-full text-sm"
                  />
                </div>

                {/* Tax Rate */}
                <div className="col-span-2">
                  <div className="flex items-center">
                    <Input
                      type="number"
                      value={item.tax}
                      onChange={(e) =>
                        handleItemChange(index, 'tax', Math.max(0, Number(e.target.value)))
                      }
                      required
                      min="0"
                      max="100"
                      step="0.1"
                      placeholder="Tax %"
                      className="w-full text-sm"
                    />
                    <span className="ml-1">%</span>
                  </div>
                </div>

                {/* Item Description */}
                <div className="col-span-12 mt-2">
                  <textarea
                    value={item.description || ''}
                    onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                    placeholder="Item description (optional)"
                    className="w-full form-textarea rounded-md border-gray-300 py-1 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    rows={2}
                  />
                </div>
              </div>
            ))}

            {formData.items.length === 0 && (
              <div className="text-center py-4 text-gray-500 border-2 border-dashed rounded-md">
                No items added. Click "Add Item" to add line items to your estimate.
              </div>
            )}
          </div>
        </div>

        {/* Totals Display */}
        <div className="bg-gray-50 p-4 rounded-md">
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>Subtotal:</span>
              <span>
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                }).format(calculateSubtotal())}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Total Tax:</span>
              <span>
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                }).format(calculateTotalTax())}
              </span>
            </div>
            <div className="flex justify-between font-medium text-lg pt-2 border-t">
              <span>Total:</span>
              <span>
                {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                }).format(calculateTotal())}
              </span>
            </div>
          </div>
        </div>

        {/* Terms and Validity */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Terms & Conditions
          </label>
          <textarea
            name="termsAndConditions"
            value={formData.termsAndConditions}
            onChange={handleInputChange}
            placeholder="Enter terms and conditions"
            className="w-full form-textarea rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            rows={4}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Valid Until
          </label>
          <Input
            type="date"
            name="validUntil"
            value={
              formData.validUntil
                ? new Date(formData.validUntil).toISOString().split('T')[0]
                : ''
            }
            onChange={handleDateChange}
            min={new Date().toISOString().split('T')[0]}
            className="w-full"
          />
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t">
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? 'Saving...'
            : isEditing
            ? 'Save Changes'
            : 'Create Estimate'}
        </Button>
      </div>
    </form>
  );
};
