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
      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <Input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className="mt-1 w-full"
              placeholder="Enter job source name"
              isInvalid={!!errors.name}
              errorMessage={errors.name}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Display Order</label>
            <Input
              type="number"
              name="displayOrder"
              value={formData.displayOrder}
              onChange={handleInputChange}
              className="mt-1 w-full"
              placeholder="Enter display order"
              min={0}
            />
            <p className="mt-1 text-sm text-gray-500">Lower numbers appear first in lists</p>
          </div>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isActive"
              name="isActive"
              checked={formData.isActive}
              onChange={handleInputChange}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
              Active
            </label>
          </div>
        </div>
        
        <div className="mt-6 flex justify-end space-x-3">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
          >
            {jobSource ? 'Update' : 'Create'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default JobSourceModal;
