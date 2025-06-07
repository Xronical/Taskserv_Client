import React, { useState } from 'react';
import { api } from '../utils/apiConfig';
import { Button } from './Button';
import { LoadingSpinner } from './LoadingSpinner';

/**
 * Debug Tool for Calendar Sync
 * This component helps diagnose and fix calendar event issues
 */
const CalendarDebugTool: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [debugData, setDebugData] = useState<any>(null);
  const [syncResult, setSyncResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchDebugData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/debug/calendar-debug');
      setDebugData(response.data);
    } catch (err) {
      console.error('Error fetching calendar debug data:', err);
      setError('Failed to fetch debug data. Check console for details.');
    } finally {
      setLoading(false);
    }
  };

  const syncCalendarEvents = async () => {
    setSyncLoading(true);
    setError(null);
    try {
      const response = await api.post('/debug/sync-calendar');
      setSyncResult(response.data);
      // Re-fetch debug data after sync
      await fetchDebugData();
    } catch (err) {
      console.error('Error syncing calendar events:', err);
      setError('Failed to sync calendar events. Check console for details.');
    } finally {
      setSyncLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-4">
      <h2 className="text-lg font-medium mb-3">Calendar Diagnostic Tool</h2>
      
      <div className="flex gap-3 mb-4">
        <Button 
          variant="secondary" 
          onClick={fetchDebugData}
          disabled={loading}
          className="flex items-center"
        >
          {loading && <LoadingSpinner size="sm" className="mr-2" />}
          Check Calendar Status
        </Button>
        
        <Button 
          variant="primary" 
          onClick={syncCalendarEvents}
          disabled={syncLoading}
          className="flex items-center"
        >
          {syncLoading && <LoadingSpinner size="sm" className="mr-2" />}
          Sync Missing Calendar Events
        </Button>
      </div>
      
      {error && (
        <div className="text-red-600 mb-4 p-3 bg-red-50 border border-red-200 rounded">
          {error}
        </div>
      )}
      
      {syncResult && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
          <h3 className="font-medium text-green-800 mb-1">Sync Results</h3>
          <div className="text-sm">
            <p><strong>Total Jobs Processed:</strong> {syncResult.summary.totalJobs}</p>
            <p><strong>New Events Created:</strong> {syncResult.summary.createdEvents}</p>
            <p><strong>Jobs Already Had Events:</strong> {syncResult.summary.alreadyExists}</p>
            <p><strong>Errors:</strong> {syncResult.summary.errors}</p>
          </div>
        </div>
      )}
      
      {debugData && (
        <div className="border rounded p-3">
          <h3 className="font-medium mb-2">Diagnostic Results</h3>
          
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div className="p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium">Jobs with Schedules</p>
              <p className="text-2xl font-bold">{debugData.scheduledJobsCount}</p>
            </div>
            
            <div className="p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium">Calendar Events</p>
              <p className="text-2xl font-bold">{debugData.calendarEventsCount}</p>
            </div>
            
            <div className="p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium">Job-Related Events</p>
              <p className="text-2xl font-bold">{debugData.jobRelatedEventsCount}</p>
            </div>
            
            <div className="p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium">Jobs Missing Events</p>
              <p className="text-2xl font-bold">{debugData.jobsWithoutEventsCount}</p>
            </div>
          </div>
          
          {debugData.jobsWithoutEventsCount > 0 && (
            <div className="mb-3">
              <h4 className="font-medium mb-1">Jobs Missing Calendar Events</h4>
              <div className="text-sm bg-yellow-50 p-2 rounded border border-yellow-200">
                {debugData.jobsWithoutEvents.map((job: any) => (
                  <div key={job.id} className="mb-1 pb-1 border-b border-yellow-100 last:border-0">
                    <div><strong>Job #{job.id}:</strong> {job.title}</div>
                    <div><strong>Scheduled:</strong> {new Date(job.scheduledAt).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="font-medium mb-1">Sample Jobs</h4>
              <div className="text-xs bg-gray-50 p-2 rounded overflow-auto max-h-40">
                <pre>{JSON.stringify(debugData.sampleScheduledJobs, null, 2)}</pre>
              </div>
            </div>
            
            <div>
              <h4 className="font-medium mb-1">Sample Calendar Events</h4>
              <div className="text-xs bg-gray-50 p-2 rounded overflow-auto max-h-40">
                <pre>{JSON.stringify(debugData.sampleCalendarEvents, null, 2)}</pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarDebugTool;
