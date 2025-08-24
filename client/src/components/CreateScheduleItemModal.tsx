import React, { useState } from 'react';
import { format } from 'date-fns';
import { Modal } from './Modal';
import { Button } from './Button';

interface CreateScheduleItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContinue: (type: 'job' | 'lead' | 'timeoff') => void;
  startTime: Date;
  endTime: Date;
}

export const CreateScheduleItemModal: React.FC<CreateScheduleItemModalProps> = ({
  isOpen,
  onClose,
  onContinue,
  startTime,
  endTime
}) => {
  const [selectedOption, setSelectedOption] = useState<'job' | 'lead' | 'timeoff'>('job');
  
  const handleContinue = () => {
    onContinue(selectedOption);
  };

  // Format the date and time for display
  const formattedDateTime = 
    `${format(startTime, 'EEE, MMM d')} • ${format(startTime, 'h:mma')} - ${format(endTime, 'h:mma')}`;  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-6 bg-white rounded-lg shadow-md max-w-md mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-800">
            What would you like to create?
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 focus:outline-none">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-6">
          <p className="text-sm text-gray-600 mb-4">{formattedDateTime}</p>
          <div className="space-y-4">
            <div
              className={`flex items-center p-3 rounded-md border cursor-pointer transition-colors ${selectedOption === 'job' ? 'bg-blue-50 border-blue-500' : 'border-gray-300 hover:bg-gray-50'}`}
              onClick={() => setSelectedOption('job')}
            >
              <input
                type="radio"
                name="scheduleOption"
                value="job"
                checked={selectedOption === 'job'}
                onChange={() => setSelectedOption('job')}
                className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
              />
              <label className="ml-3 text-sm text-gray-700">Job</label>
            </div>

            <div
              className={`flex items-center p-3 rounded-md border cursor-pointer transition-colors ${selectedOption === 'lead' ? 'bg-blue-50 border-blue-500' : 'border-gray-300 hover:bg-gray-50'}`}
              onClick={() => setSelectedOption('lead')}
            >
              <input
                type="radio"
                name="scheduleOption"
                value="lead"
                checked={selectedOption === 'lead'}
                onChange={() => setSelectedOption('lead')}
                className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
              />
              <label className="ml-3 text-sm text-gray-700">Lead</label>
            </div>

            <div
              className={`flex items-center p-3 rounded-md border cursor-pointer transition-colors ${selectedOption === 'timeoff' ? 'bg-blue-50 border-blue-500' : 'border-gray-300 hover:bg-gray-50'}`}
              onClick={() => setSelectedOption('timeoff')}
            >
              <input
                type="radio"
                name="scheduleOption"
                value="timeoff"
                checked={selectedOption === 'timeoff'}
                onChange={() => setSelectedOption('timeoff')}
                className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
              />
              <label className="ml-3 text-sm text-gray-700">Time Off</label>
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-4">
          <Button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleContinue}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Continue
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default CreateScheduleItemModal;
