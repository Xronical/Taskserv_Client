import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Input } from './Input';
import TimePicker from './TimePicker';
import { userAPI } from '../utils/apiConfig';
import { calendarAPI } from '../utils/apiConfig';

interface User {
  id: string;
  name: string;
  email: string;
}

interface TimeOffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  selectedDate?: Date;
}

const TIME_OFF_REASONS = [
  'Vacation',
  'Sick Leave',
  'Personal Day',
  'Emergency',
  'Bereavement',
  'Medical Appointment',
  'Other'
];

const TimeOffModal: React.FC<TimeOffModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  selectedDate
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [startTime, setStartTime] = useState<string>('09:00');
  const [endTime, setEndTime] = useState<string>('17:00');
  const [isAllDay, setIsAllDay] = useState<boolean>(false);
  const [note, setNote] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // Initialize dates from selectedDate prop
  useEffect(() => {
    if (selectedDate) {
      const dateStr = selectedDate.toISOString().split('T')[0];
      setStartDate(dateStr);
      setEndDate(dateStr);
    }
  }, [selectedDate]);

  // Fetch users when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchUsers();
    }
  }, [isOpen]);
  const fetchUsers = async () => {
    try {
      const response = await userAPI.getAll();
      setUsers(response.data.data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      setError('Failed to load users');
    }
  };

  // Validation helper
  const validateDates = () => {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (end < start) {
        setError('End date cannot be before start date');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validation
    if (!selectedUser) {
      setError('Please select a user');
      return;
    }
    if (!reason) {
      setError('Please select a reason');
      return;
    }
    if (!startDate) {
      setError('Please select a start date');
      return;
    }
    if (!endDate) {
      setError('Please select an end date');
      return;
    }

    // Validate date logic
    if (!validateDates()) {
      return;
    }

    setLoading(true);

    try {
      const selectedUserData = users.find(user => user.id === selectedUser);
      
      // Format the start and end datetime
      let startDateTime, endDateTime;
      
      if (isAllDay) {
        startDateTime = new Date(`${startDate}T00:00:00`);
        endDateTime = new Date(`${endDate}T23:59:59`);
      } else {
        startDateTime = new Date(`${startDate}T${startTime}:00`);
        endDateTime = new Date(`${endDate}T${endTime}:00`);
      }      const eventData = {
        title: `Time off | ${selectedUserData?.name || 'Unknown User'}`,
        startTime: startDateTime.toISOString(),
        endTime: endDateTime.toISOString(),
        userId: parseInt(selectedUser),
        description: `${reason}${note ? ` - ${note}` : ''}`
      };

      await calendarAPI.createEvent(eventData);
      
      // Reset form
      resetForm();
      onSuccess?.();
      onClose();
    } catch (error: any) {
      console.error('Error creating time off event:', error);
      setError(error.response?.data?.message || 'Failed to create time off event');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedUser('');
    setReason('');
    setStartDate('');
    setEndDate('');
    setStartTime('09:00');
    setEndTime('17:00');
    setIsAllDay(false);
    setNote('');
    setError('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add time off" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Select User */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Select user
          </label>
          <select
            value={selectedUser}
            onChange={(e) => setSelectedUser(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          >            <option value="">Choose a user...</option>
            {Array.isArray(users) && users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>

        {/* Reason */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Reason
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
          >
            <option value="">Choose a reason...</option>
            {TIME_OFF_REASONS.map((reasonOption) => (
              <option key={reasonOption} value={reasonOption}>
                {reasonOption}
              </option>
            ))}
          </select>
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Starts
            </label>            <Input
              type="date"
              value={startDate}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setStartDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ends
            </label>
            <Input
              type="date"
              value={endDate}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEndDate(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Time Range (shown only if not all-day) */}
        {!isAllDay && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                At
              </label>              <TimePicker
                value={startTime}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                To
              </label>
              <TimePicker
                value={endTime}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setEndTime(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* All-day Checkbox */}
        <div className="flex items-center">
          <input
            type="checkbox"
            id="allDay"
            checked={isAllDay}
            onChange={(e) => setIsAllDay(e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="allDay" className="ml-2 block text-sm text-gray-700">
            All-day event
          </label>
        </div>

        {/* Note */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Add a note
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a note"
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={loading}          >
            {loading ? 'Adding...' : 'Add time off'}
          </Button>        </div>
        </form>
    </Modal>
  );
};

export default TimeOffModal;
