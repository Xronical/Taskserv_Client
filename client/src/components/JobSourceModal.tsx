import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { Modal } from './Modal';
import { Input } from './Input';
import { Button } from './Button';
import { api } from '../utils/apiConfig';

interface JobSource {
  id: number;
  name: string;
  displayOrder: number;
  isActive: boolean;
}

interface JobSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobSource?: JobSource | null;
  onSuccess: () => void;
}

const JobSourceModal: React.FC<JobSourceModalProps> = ({
  isOpen,
  onClose,
  jobSource,
  onSuccess
}) => {
  const [formData, setFormData] = useState({
    name: '',
    displayOrder: 0,
    isActive: true
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (jobSource) {
      setFormData({
        name: jobSource.name,
        displayOrder: jobSource.displayOrder,
        isActive: jobSource.isActive
      });
    } else {
      setFormData({
        name: '',
        displayOrder: 0,
        isActive: true
      });
    }
  }, [jobSource, isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? parseInt(value) || 0 : value
    }));
    
    // Clear error when user types
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      if (jobSource?.id) {
        // Update existing job source
        await api.put(`/job-sources/${jobSource.id}`, formData);
        toast.success('Job source updated successfully');
      } else {
        // Create new job source
        await api.post('/job-sources', formData);
        toast.success('Job source created successfully');
      }
      
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error saving job source:', error);
      toast.error('Failed to save job source');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={jobSource ? 'Edit Job Source' : 'Add Job Source'}
    >
      <div className="p-6 bg-white rounded-lg shadow-md max-w-lg mx-auto">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <Input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Display Order</label>
            <Input
              type="number"
              name="displayOrder"
              value={formData.displayOrder}
              onChange={handleInputChange}
              className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">Lower numbers appear first in lists</p>
          </div>
          <div className="flex items-center">
            <Input
              type="checkbox"
              name="isActive"
              checked={formData.isActive}
              onChange={handleInputChange}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label className="ml-2 text-sm text-gray-700">Active</label>
          </div>
          <div className="flex justify-end space-x-4 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              {jobSource ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default JobSourceModal;
