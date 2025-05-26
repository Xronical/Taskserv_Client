import React from 'react';
import { Calendar } from '../components/Calendar';
import { useAuth } from '../hooks/useAuth';

const CalendarPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Calendar</h1>
        <p className="text-gray-600">
          Manage your schedule and appointments
        </p>
      </div>

      <Calendar userId={user?.role === 'Technician' ? user.id : undefined} />
    </div>
  );
};

export default CalendarPage;
