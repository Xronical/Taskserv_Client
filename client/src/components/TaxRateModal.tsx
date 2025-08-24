import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { XIcon } from '@heroicons/react/outline';
import { api } from '../utils/apiConfig';
import { toast } from 'react-toastify';
import { Modal } from './Modal';

interface TaxRate {
  id?: number;
  name: string;
  rate: number;
  description?: string;
  isDefault: boolean;
  isActive: boolean;
}

interface TaxRateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  taxRate?: TaxRate | null;
  mode: 'add' | 'edit';
}

const TaxRateModal: React.FC<TaxRateModalProps> = ({
  isOpen,
  onClose,
  onSave,
  taxRate,
  mode
}) => {
  const [formData, setFormData] = useState<TaxRate>({
    name: '',
    rate: 0,
    description: '',
    isDefault: false,
    isActive: true
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (taxRate && mode === 'edit') {
      setFormData({
        id: taxRate.id,
        name: taxRate.name,
        rate: taxRate.rate,
        description: taxRate.description || '',
        isDefault: taxRate.isDefault,
        isActive: taxRate.isActive
      });
    } else {
      // Reset for add mode
      setFormData({
        name: '',
        rate: 0,
        description: '',
        isDefault: false,
        isActive: true
      });
    }
  }, [taxRate, mode, isOpen]);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    if (name === 'rate') {
      // Ensure rate is a valid number between 0 and 100
      const numValue = parseFloat(value);
      if (!isNaN(numValue) && numValue >= 0 && numValue <= 100) {
        setFormData(prev => ({
          ...prev,
          rate: numValue
        }));
      }
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' 
        ? (e.target as HTMLInputElement).checked 
        : type === 'number' 
          ? parseFloat(value) 
          : value
    }));
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate rate
      if (formData.rate < 0 || formData.rate > 100) {
        throw new Error('Tax rate must be between 0 and 100');
      }

      // If setting as default, first clear other defaults
      if (formData.isDefault) {
        const taxRates = await api.get('/tax-rates');
        const currentDefaults = (taxRates.data.data || []).filter((tr: TaxRate) => tr.isDefault);
        
        await Promise.all(currentDefaults.map((tr: TaxRate) => 
          api.put(`/tax-rates/${tr.id}`, {
            ...tr,
            isDefault: false
          })
        ));
      }

      // Format data for submission
      const submitData = {
        ...formData,
        rate: Number(formData.rate.toFixed(2)) // Ensure rate has max 2 decimal places
      };

      if (mode === 'add') {
        await api.post('/tax-rates', submitData);
        toast.success('Tax rate added successfully');
      } else {
        await api.put(`/tax-rates/${formData.id}`, submitData);
        toast.success('Tax rate updated successfully');
      }
      onSave();
      onClose();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      toast.error(`Failed to ${mode === 'add' ? 'add' : 'update'} tax rate: ${errorMessage}`);
      console.error(`Error ${mode === 'add' ? 'adding' : 'updating'} tax rate:`, error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`${mode === 'add' ? 'Add' : 'Edit'} Tax Rate`}>
      <form onSubmit={handleSubmit} className="space-y-6 p-6 bg-white rounded-lg shadow-md max-w-lg mx-auto">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">
            Name
          </label>
          <Input
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            placeholder="Tax Rate Name"
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div>
          <label htmlFor="rate" className="block text-sm font-medium text-gray-700">
            Rate (%)
          </label>
          <Input
            id="rate"
            name="rate"
            type="number"
            step="0.01"
            min="0"
            max="100"
            value={formData.rate}
            onChange={handleChange}
            required
            placeholder="Tax Rate Percentage"
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={3}
            placeholder="Description (optional)"
            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div className="flex items-center">
          <input
            id="isDefault"
            name="isDefault"
            type="checkbox"
            checked={formData.isDefault}
            onChange={handleChange}
            className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <label htmlFor="isDefault" className="ml-2 text-sm text-gray-700">
            Set as default tax rate
          </label>
        </div>

        <div className="flex items-center">
          <input
            id="isActive"
            name="isActive"
            type="checkbox"
            checked={formData.isActive}
            onChange={handleChange}
            className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <label htmlFor="isActive" className="ml-2 text-sm text-gray-700">
            Active
          </label>
        </div>

        <div className="flex justify-end space-x-4 mt-6">
          <Button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            loading={isSubmitting}
          >
            {mode === 'add' ? 'Add' : 'Update'} Tax Rate
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TaxRateModal;