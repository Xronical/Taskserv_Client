import React, { useState } from 'react';
import { Calendar } from '../components/Calendar';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/Button';
import { useHistory } from 'react-router-dom';
import { 
  CalendarIcon, 
  PlusIcon,
  FilterIcon,
  CogIcon
} from '@heroicons/react/outline';

const CalendarPage: React.FC = () => {
  const { user } = useAuth();
  const history = useHistory();
  const [filterOpen, setFilterOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleCreateJob = () => {
    history.push('/jobs/new');
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Compact Header - No wasted margins */}
      <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 py-3 shadow-sm">
        <div className="flex justify-between items-center">
          {/* Title section - more compact */}
          <div className="flex items-center">
            <CalendarIcon className="h-5 w-5 mr-2 text-gray-600" />
            <div>
              <h1 className="text-lg font-semibold text-gray-800">Schedule</h1>
              <p className="text-gray-500 text-xs">
                View and manage your jobs and appointments
              </p>
            </div>
          </div>          {/* Action buttons */}
          <div className="flex items-center space-x-3">
            <Button
              variant="secondary"
              onClick={() => setFilterOpen(!filterOpen)}
              className={`bg-white border-gray-200 shadow-sm flex items-center text-sm ${filterOpen ? 'bg-gray-50 text-gray-700' : ''} transition-all duration-200`}
            >
              <FilterIcon className="h-4 w-4 mr-1" />
              Filter
            </Button>
            
            <Button
              variant="secondary"
              onClick={() => setSettingsOpen(!settingsOpen)}
              className={`bg-white border-gray-200 shadow-sm flex items-center text-sm ${settingsOpen ? 'bg-gray-50 text-gray-700' : ''} transition-all duration-200`}
            >
              <CogIcon className="h-4 w-4 mr-1" />
              Settings
            </Button>
            
            <Button
              variant="primary"
              onClick={handleCreateJob}
              className="bg-blue-600 hover:bg-blue-700 shadow-sm transition-all duration-200 flex items-center text-sm"
            >
              <PlusIcon className="h-4 w-4 mr-1" />
              New Job
            </Button>
          </div>
        </div>
      </div>
      
      {/* Filter panel - slides down when open */}
      {filterOpen && (
        <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 py-3 animate-slideDown">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-medium text-gray-700 text-sm">Filter Jobs</h3>
            <button 
              onClick={() => setFilterOpen(false)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <div className="min-w-0 flex-1 md:flex-none md:w-44">
              <label className="block text-xs font-medium text-gray-700 mb-1">Technician</label>
              <select className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500">
                <option value="">All Technicians</option>
                {/* Add technicians options here */}
              </select>
            </div>
            <div className="min-w-0 flex-1 md:flex-none md:w-44">
              <label className="block text-xs font-medium text-gray-700 mb-1">Job Type</label>
              <select className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500">
                <option value="">All Job Types</option>
                {/* Add job types options here */}
              </select>
            </div>
            <div className="min-w-0 flex-1 md:flex-none md:w-44">
              <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
              <select className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500">
                <option value="">All Statuses</option>
                <option value="Scheduled">Scheduled</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div className="flex items-end space-x-2 ml-auto">
              <Button 
                variant="secondary" 
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm px-3 py-1.5"
              >
                Reset
              </Button>
              <Button 
                variant="primary" 
                className="bg-blue-600 hover:bg-blue-700 text-sm px-3 py-1.5"
              >
                Apply
              </Button>
            </div>
          </div>
        </div>
      )}      {/* Full-width Calendar - No margins or padding */}
      <div className="flex-1 min-h-0">
        <Calendar 
          userId={user?.role === 'Technician' ? user.id : undefined} 
          defaultView="week"
          showSettingsDrawer={settingsOpen}
          onSettingsDrawerClose={() => setSettingsOpen(false)}
        />
      </div>
    </div>
  );
};

export default CalendarPage;
