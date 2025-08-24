import React from 'react';
import { useHistory } from 'react-router-dom';
import { Button } from './Button';
import { Input } from './Input';
import { api } from '../utils/apiConfig';
import { toastService } from '../utils/toast';
import { Lead } from '../types';

interface JobData {
  title: string;
  description?: string;
  assignedToId?: number;
}

interface ConvertToJobModalProps {
  lead: Lead;
  onClose: () => void;
  isOpen: boolean;
  onConvert: (jobData: JobData) => Promise<void>;
}

export const ConvertToJobModal: React.FC<ConvertToJobModalProps> = ({
  lead,
  onClose,
  isOpen,
  onConvert
}) => {
  const history = useHistory();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const jobData: JobData = {
        title: lead.name,
        description: lead.notes
      };

      await onConvert(jobData);    } catch (error) {
      console.error('Error converting lead to job:', error);
      toastService.error('Failed to convert lead to job');
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">
            Convert Lead to Job
          </h3>
          <form onSubmit={handleSubmit}>
            <div className="mt-2 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Client
                </label>
                <div className="mt-1 text-gray-900">
                  {lead.client?.name || 'No client assigned'}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Contact Info
                </label>
                <div className="mt-1 text-gray-600">
                  <div>{lead.email}</div>
                  <div>{lead.phone}</div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Source
                </label>
                <div className="mt-1 text-gray-600">{lead.source}</div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Notes
                </label>
                <div className="mt-1 text-gray-600 whitespace-pre-wrap">
                  {lead.notes || 'No notes'}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <Button
                variant="secondary"
                onClick={onClose}
                type="button"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                variant="success"
                type="submit"
                disabled={isSubmitting}
                loading={isSubmitting}
              >
                Convert to Job
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
