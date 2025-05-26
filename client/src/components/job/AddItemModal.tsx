import React, { useState } from 'react';
import { Button } from '../Button';

interface JobItem {
  id?: number;
  name: string;
  quantity: number;
  price: number;
  cost: number;
  isTaxable: boolean;
  discount?: number;
}

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: Omit<JobItem, 'id'>) => void;
  initialData?: Partial<JobItem>;
}

const AddItemModal: React.FC<AddItemModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave,
  initialData = { 
    name: '', 
    quantity: 1, 
    price: 0, 
    cost: 0, 
    isTaxable: true, 
    discount: 0 
  }
}) => {
  const [formData, setFormData] = useState<Omit<JobItem, 'id'>>({
    name: initialData.name || '',
    quantity: initialData.quantity || 1,
    price: initialData.price || 0,
    cost: initialData.cost || 0,
    isTaxable: initialData.isTaxable !== undefined ? initialData.isTaxable : true,
    discount: initialData.discount || 0
  });

  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value
    });
  };

  const handleSubmit = () => {
    if (!formData.name) {
      setError('Item name is required');
      return;
    }
    onSave(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Add job item</h3>
          <button 
            className="text-gray-400 hover:text-gray-600"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        
        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-4">
            {error}
          </div>
        )}

        <div className="mb-3">
          <label className="block text-sm text-gray-600 mb-1">Item Name</label>
          <input 
            className="w-full border rounded p-2 focus:ring-2 focus:ring-yellow-400" 
            type="text" 
            name="name"
            value={formData.name} 
            onChange={handleChange} 
          />
        </div>
        
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Quantity</label>
            <input 
              className="w-full border rounded p-2" 
              type="number" 
              name="quantity"
              min={1} 
              step={1} 
              value={formData.quantity} 
              onChange={handleChange} 
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Price</label>
            <input 
              className="w-full border rounded p-2" 
              type="number" 
              name="price"
              min={0} 
              step="0.01" 
              value={formData.price} 
              onChange={handleChange} 
            />
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Cost</label>
            <input 
              className="w-full border rounded p-2" 
              type="number" 
              name="cost"
              min={0} 
              step="0.01" 
              value={formData.cost} 
              onChange={handleChange} 
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Discount</label>
            <input 
              className="w-full border rounded p-2" 
              type="number" 
              name="discount"
              min={0} 
              step="0.01" 
              value={formData.discount || 0} 
              onChange={handleChange} 
            />
          </div>
        </div>
        
        <label className="flex items-center gap-2 mt-4">
          <input 
            type="checkbox" 
            name="isTaxable"
            className="rounded text-yellow-500 focus:ring-yellow-400"
            checked={formData.isTaxable} 
            onChange={handleChange} 
          />
          <span>Taxable Item</span>
        </label>
        
        <div className="flex justify-end gap-2 mt-6">
          <Button 
            className="bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl px-5" 
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button 
            className="bg-[#FFD600] hover:bg-[#E6C200] text-gray-900 rounded-xl px-5" 
            onClick={handleSubmit}
            disabled={!formData.name}
          >
            Add Item
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AddItemModal;
