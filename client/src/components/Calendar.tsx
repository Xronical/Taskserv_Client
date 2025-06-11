import React, { useState, useEffect } from 'react';
import { Calendar as BigCalendar, dateFnsLocalizer, View } from 'react-big-calendar';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import { format, parse, startOfWeek, getDay, addDays } from 'date-fns';
import { enUS } from 'date-fns/locale';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';
import { calendarAPI, calendarSettingsAPI } from '../utils/apiConfig';
import JobQuickViewModal from './job/JobQuickViewModal';
import CreateScheduleItemModal from './CreateScheduleItemModal';
import TimeOffModal from './TimeOffModal';
import CalendarSettings from './CalendarSettings';
import { Modal } from './Modal';
import { Button } from './Button';
import '../styles/calendar.css';
import { useHistory } from 'react-router-dom';
import { toastService } from '../utils/toast';
import { CalendarSettings as CalendarSettingsType } from '../types/calendarSettings';
import { isTimeSlotInWorkingHours, shouldGreyOutNonWorkingHours } from '../utils/workingHours';

// Helper function to adjust color brightness (darken/lighten)
const adjustColor = (color: string, amount: number) => {
  return '#' + color.replace(/^#/, '').replace(/../g, color => 
    ('0' + Math.min(255, Math.max(0, parseInt(color, 16) + amount)).toString(16)).substr(-2)
  );
};

const locales = {
  'en-US': enUS
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

// Create a draggable and resizable calendar
const DragAndDropCalendar = withDragAndDrop(BigCalendar);

interface CalendarEvent {
  id: number;
  title: string;
  startTime: string;
  endTime: string;
  userId?: number;
  jobId?: number;  user?: {
    id: number;
    name: string;
    scheduleColor?: string;
  };
  job?: {
    id: number;
    title: string;
    status: string;
    client?: {
      id: number;
      name: string;
      email?: string;
      phone?: string;
    };
    jobAddress?: string;
    jobCity?: string;
    jobState?: string;
    jobZipCode?: string;
    jobContactPhone?: string;
    jobContactEmail?: string;
    jobContactName?: string;
    total?: number;
    jobType?: {
      id: number;
      name: string;
    };
    description?: string;
  };
}

interface CalendarProps {
  userId?: number; // Optional - to filter by technician
  defaultView?: View;
  onEventClick?: (jobId: number) => void; // Callback for when job is clicked
  showSettingsDrawer?: boolean; // Controls the settings drawer visibility
  onSettingsDrawerClose?: () => void; // Callback when settings drawer is closed
}

export const Calendar: React.FC<CalendarProps> = ({ 
  userId, 
  defaultView = 'week',
  onEventClick,
  showSettingsDrawer = false,
  onSettingsDrawerClose
}) => {const [events, setEvents] = useState<CalendarEvent[]>([]);  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showJobQuickView, setShowJobQuickView] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTimeOffModal, setShowTimeOffModal] = useState(false);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<{start: Date; end: Date} | null>(null);
  const [selectedJobDetails, setSelectedJobDetails] = useState<any>(null);
  const [calendarView, setCalendarView] = useState<View>(defaultView);
  const [calendarSettings, setCalendarSettings] = useState<CalendarSettingsType | null>(null);
  const history = useHistory();
  useEffect(() => {
    loadEvents();
    loadCalendarSettings();
  }, [userId]);  const loadCalendarSettings = async () => {
    try {
      const response = await calendarSettingsAPI.getSettings();
      console.log('Calendar settings loaded:', response.data);
      setCalendarSettings(response.data);
    } catch (error) {
      console.error('Error loading calendar settings:', error);
    }
  };  const loadEvents = async () => {
    try {
      const response = await calendarAPI.getEvents(userId);
      
      // Check if the response contains valid data
      if (!Array.isArray(response.data)) {
        console.error('Invalid calendar data received:', response.data);
        return;
      }
      
      // Filter out events with invalid dates
      const validEvents = response.data.filter(event => {
        try {
          // Check if dates are valid
          const start = new Date(event.startTime);
          const end = new Date(event.endTime);
          return !isNaN(start.getTime()) && !isNaN(end.getTime());
        } catch (e) {
          console.error('Event has invalid dates:', event, e);
          return false;
        }
      });
      
      // Debug logging for time-off events
      validEvents.forEach(event => {
        if (event.title?.includes('Time off')) {
          console.log('Time-off event data:', {
            id: event.id,
            title: event.title,
            user: event.user,
            userId: event.userId
          });
        }
      });
      
      console.log(`Setting ${validEvents.length} valid events (filtered from ${response.data.length} total)`);
      setEvents(validEvents);
    } catch (error) {
      console.error('Error loading calendar events:', error);
    }
  };  // Transform calendar events for display
  const calendarEvents = events.map(event => {
    // Generate a safe title
    let title = event.title || 'Untitled Event';
    
    // Fix time-off event titles to show proper user name
    if (title.includes('Time off') && event.user?.name) {
      title = `Time off | ${event.user.name}`;
    } else if (event.job) {
      const clientName = event.job.client?.name || 'Client';
      // Keep titles shorter by only showing client name in most cases
      title = clientName;
    }
    
    // Ensure dates are valid
    let startDate = new Date();
    let endDate = new Date();
    try {
      startDate = new Date(event.startTime);
      if (isNaN(startDate.getTime())) {
        startDate = new Date(); // Fallback to current time
      }
    } catch (e) {
      console.error('Error parsing start time:', e);
    }
    
    try {
      endDate = new Date(event.endTime);
      if (isNaN(endDate.getTime())) {
        // Default to 1 hour after start
        endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
      }
    } catch (e) {
      console.error('Error parsing end time:', e);
      endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
    }
    
    // Format address if job exists
    let address = '';
    if (event.job?.jobAddress) {
      address = event.job.jobAddress;
      if (event.job.jobCity) address += `, ${event.job.jobCity}`;
      if (event.job.jobState) address += ` ${event.job.jobState}`;
    }
    
    return {
      id: event.id,
      title: title,
      start: startDate,
      end: endDate,
      resource: event, // Store the full event object for reference
      jobId: event.jobId,
      status: event.job?.status || 'Unknown',
      address: address,
    };
  });  // Event styling
  const eventStyleGetter = (event: any) => {
    // Get the original event object from the resource property
    const originalEvent = event.resource || {};
    
    // Default color if none is specified
    let backgroundColor = '#3788d8';
    let borderColor = '#2C6EB2';
    
    if (calendarSettings && originalEvent) {
      const colorBy = calendarSettings.colorBy;
      
      if (colorBy === 'Tech' && originalEvent.user?.scheduleColor) {
        // Color by technician
        backgroundColor = originalEvent.user.scheduleColor;
        borderColor = adjustColor(backgroundColor, -20); // Darker border
      } else if (colorBy === 'JobType' && originalEvent.job?.jobType?.id) {
        // Color by job type - use a consistent color based on job type ID
        const jobTypeColors = [
          '#4CAF50', // Green
          '#2196F3', // Blue
          '#FFC107', // Amber
          '#9C27B0', // Purple
          '#F44336', // Red
          '#009688', // Teal
          '#FF5722'  // Deep Orange
        ];
        const colorIndex = (originalEvent.job.jobType.id % jobTypeColors.length);
        backgroundColor = jobTypeColors[colorIndex];
        borderColor = adjustColor(backgroundColor, -20);
      } else if (colorBy === 'Status' && originalEvent.job?.status) {
        // Color by job status
        switch (originalEvent.job.status) {
          case 'Submitted':
            backgroundColor = '#42A5F5'; // Blue
            break;
          case 'InProgress':
            backgroundColor = '#66BB6A'; // Green
            break;
          case 'Pending':
            backgroundColor = '#FFA726'; // Orange
            break;
          case 'WaitingOnParts':
            backgroundColor = '#AB47BC'; // Purple
            break;
          case 'AwaitingApproval':
            backgroundColor = '#8D6E63'; // Brown
            break;
          case 'Unscheduled':
            backgroundColor = '#78909C'; // Blue Grey
            break;
          case 'Completed':
            backgroundColor = '#26A69A'; // Teal
            break;
          case 'Cancelled':
            backgroundColor = '#EF5350'; // Red
            break;
          default:
            backgroundColor = '#3788d8'; // Default blue
        }
        borderColor = adjustColor(backgroundColor, -20);
      }
    } 
    // Fallback to the existing color logic
    else if (originalEvent.user?.scheduleColor) {
      backgroundColor = originalEvent.user.scheduleColor;
      borderColor = adjustColor(backgroundColor, -20); // Darker border
    } 
    else if (originalEvent.job?.status) {
      switch (originalEvent.job.status) {
        case 'Submitted':
          backgroundColor = '#42A5F5'; // Blue
          break;
        case 'InProgress':
          backgroundColor = '#66BB6A'; // Green
          break;
        case 'Pending':
          backgroundColor = '#FFA726'; // Orange
          break;
        case 'WaitingOnParts':
          backgroundColor = '#AB47BC'; // Purple
          break;
        case 'AwaitingApproval':
          backgroundColor = '#8D6E63'; // Brown
          break;
        case 'Unscheduled':
          backgroundColor = '#78909C'; // Blue Grey
          break;
        case 'Completed':
          backgroundColor = '#26A69A'; // Teal
          break;
        case 'Cancelled':
          backgroundColor = '#EF5350'; // Red
          break;
        default:
          backgroundColor = '#3788d8'; // Default blue
      }
      borderColor = adjustColor(backgroundColor, -20);
    }    return {
      style: {
        backgroundColor,
        borderColor,
        borderRadius: '4px',
        color: '#fff',
        border: 'none',
        display: 'block',
        boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
      }
    };
  };// Custom event component with tooltip
  const EventComponent = ({ event }: { event: any }) => {
    // Get time range for display
    const getTimeRange = () => {
      const startStr = format(event.start, 'h:mm a');
      const endStr = format(event.end, 'h:mm a');
      return `${startStr} - ${endStr}`;
    };
    
    // Get status badge class
    const getStatusBadgeClass = () => {
      if (!event.status) return 'bg-gray-200 text-gray-800';
      
      switch (event.status.toLowerCase()) {
        case 'completed': return 'bg-green-100 text-green-800';
        case 'in progress': return 'bg-blue-100 text-blue-800';
        case 'scheduled': return 'bg-purple-100 text-purple-800';
        case 'cancelled': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
      }
    };

    // Get status icon
    const getStatusIcon = () => {
      if (!event.status) return null;
      
      switch (event.status.toLowerCase()) {
        case 'completed': 
          return <svg className="h-3 w-3 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>;
        case 'in progress': 
          return <svg className="h-3 w-3 text-blue-500 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>;
        case 'scheduled': 
          return <svg className="h-3 w-3 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>;
        case 'cancelled': 
          return <svg className="h-3 w-3 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>;
        default: 
          return <svg className="h-3 w-3 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>;
      }
    };
    
    return (
      <div className="rbc-event-content relative group">        {/* Simple, minimal event content */}
        <div className="font-medium text-xs truncate">{formatEventTitle(event)}</div>
        
        {/* Enhanced Tooltip (only visible on hover) */}
        <div className="calendar-event-tooltip hidden group-hover:block absolute top-full left-1/2 transform -translate-x-1/2 mt-1 z-50">
          <div className="p-2 bg-white rounded-lg shadow-lg border border-gray-200 text-sm max-w-xs">
            <div className="flex items-center justify-between mb-1">
              <div className="font-medium text-gray-900">{formatEventTitle(event)}</div>
              <span className={`px-1 py-0.5 rounded-full text-xs flex items-center ${getStatusBadgeClass()}`}>
                {getStatusIcon()}
                <span className="ml-1">{event.status || 'No Status'}</span>
              </span>
            </div>
            
            <div className="text-xs text-gray-600 mb-1 flex items-center">
              <svg className="h-3 w-3 mr-1 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {getTimeRange()}
            </div>
            
            {event.address && (
              <div className="text-xs text-gray-600 mb-1 flex items-center">
                <svg className="h-3 w-3 mr-1 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                </svg>
                {event.address}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };
  // Format event title using schedule format template
  const formatEventTitle = (event: any) => {
    const originalEvent = event?.resource;
    
    // Handle time-off events specially
    if (originalEvent?.title?.includes('Time off')) {
      const userName = originalEvent?.user?.name || 'Unknown User';
      return `Time off | ${userName}`;
    }
    
    if (!originalEvent?.job || !calendarSettings?.scheduleFormat) {
      return event.title || 'Untitled Event';
    }
    
    const job = originalEvent.job;
    const template = calendarSettings.scheduleFormat;
    
    // Replace all placeholders with actual values
    return template
      .replace(/{{job_id}}/g, job.id || '')
      .replace(/{{client_name}}/g, job.client?.name || '')
      .replace(/{{first_name}}/g, job.client?.firstName || '')
      .replace(/{{last_name}}/g, job.client?.lastName || '')
      .replace(/{{company_name}}/g, job.client?.companyName || '')
      .replace(/{{job_type}}/g, job.jobType?.name || '')
      .replace(/{{job_status}}/g, job.status || '')
      .replace(/{{job_address}}/g, job.jobAddress || '')
      .replace(/{{tech_name}}/g, originalEvent.user?.name || '');
  };
  const handleSelectEvent = (calEvent: any) => {
    const event = calEvent.resource;
    
    if (event.jobId && event.job) {
      // For jobs, show the quick view modal
      setSelectedJobDetails({
        id: event.jobId,
        jobId: `JOB-${event.jobId}`,
        title: event.job.title,
        scheduledAt: event.startTime,
        endTime: event.endTime,
        status: event.job.status,
        client: event.job.client || { id: 0, name: 'Unknown Client' },
        jobAddress: event.job.jobAddress,
        jobCity: event.job.jobCity,
        jobState: event.job.jobState,
        jobZipCode: event.job.jobZipCode,
        jobContactPhone: event.job.jobContactPhone,
        jobContactEmail: event.job.jobContactEmail,
        jobContactName: event.job.jobContactName,
        total: event.job.total,
        technician: event.user,
        jobType: event.job.jobType,
        description: event.job.description
      });
      setShowJobQuickView(true);
      
      // If there's a click handler, call it
      if (onEventClick) {
        onEventClick(event.jobId);
      }
    } else {
      // For regular calendar events (including time-off)
      setSelectedEvent(event);
      setShowEventModal(true);
    }
  };
  const handleDoubleClickEvent = (calEvent: any) => {
    const event = calEvent.resource;
    if (event.jobId) {
      // Navigate to job details on double click
      history.push(`/jobs/${event.jobId}`);
    }
  };
  const handleSelectSlot = ({ start, end }: { start: Date; end: Date }) => {
    setSelectedTimeSlot({ start, end });
    setShowCreateModal(true);
  };

  const handleSaveEvent = async (eventData: Partial<CalendarEvent>) => {
    try {
      if (selectedEvent?.id) {
        // Update existing event
        await calendarAPI.updateEvent(selectedEvent.id, eventData);
      } else {
        // Create new event
        await calendarAPI.createEvent(eventData);
      }
      setShowEventModal(false);
      loadEvents();
    } catch (error) {
      console.error('Error saving event:', error);
    }
  };  const handleDeleteEvent = async (eventId: number) => {
    try {
      await calendarAPI.deleteEvent(eventId);
      setShowEventModal(false);
      loadEvents();
    } catch (error) {
      console.error('Error deleting event:', error);
    }
  };  // Handle event resizing (changing duration)
  const handleEventResize = async ({ event, start, end }: any) => {
    try {
      // Get the original event from resource
      const originalEvent = event.resource;
      
      // Update the calendar event with new times
      const response = await calendarAPI.updateEvent(event.id, {
        startTime: start.toISOString(),
        endTime: end.toISOString()
      });
      
      // Reload events to reflect changes
      await loadEvents();
      
      // If this was a job event, show detailed feedback
      if (originalEvent.jobId) {
        const formattedStart = format(start, 'MMM d, yyyy h:mm a');
        const formattedEnd = format(end, 'h:mm a');
        toastService.success(`Job rescheduled to ${formattedStart} - ${formattedEnd}`);
      } else {
        toastService.success('Calendar event updated successfully');
      }
    } catch (error) {
      console.error('Error resizing event:', error);
      toastService.error('Failed to update schedule: ' + (error instanceof Error ? error.message : 'Unknown error'));
      
      // Reload events to revert UI state
      loadEvents();
    }
  };    // Handle event dragging (moving to different time/day)
  const handleEventDrop = async ({ event, start, end }: any) => {
    try {
      // Get the original event from resource
      const originalEvent = event.resource;
      
      // Update the calendar event with new times
      const response = await calendarAPI.updateEvent(event.id, {
        startTime: start.toISOString(),
        endTime: end.toISOString()
      });
      
      // Check if the server indicates this was a job-related event
      const isJobEvent = originalEvent.jobId || 
        (response.data && response.data._meta && response.data._meta.isJobEvent);
      
      // Reload events to reflect changes
      await loadEvents();
      
      // Format dates for display
      const formattedStart = format(start, 'MMM d, yyyy h:mm a');
      const formattedEnd = format(end, 'h:mm a');
      
      // Show appropriate success message
      if (isJobEvent) {
        toastService.success(`Job rescheduled to ${formattedStart} - ${formattedEnd}`);
      } else {
        toastService.success(`Event moved to ${formattedStart} - ${formattedEnd}`);
      }
    } catch (error) {
      console.error('Error dropping event:', error);
      toastService.error('Failed to update schedule: ' + (error instanceof Error ? error.message : 'Unknown error'));
      
      // Reload events to revert UI state
      loadEvents();
    }
  };
  const handleCreateItemSelection = (type: 'job' | 'lead' | 'timeoff') => {
    setShowCreateModal(false);
    
    if (!selectedTimeSlot) return;
    
    const { start, end } = selectedTimeSlot;
    
    switch (type) {
      case 'job':
        // Navigate to job creation with pre-filled date/time
        history.push(`/jobs/new?scheduledStart=${start.toISOString()}&scheduledEnd=${end.toISOString()}`);
        break;
      case 'lead':
        // Navigate to lead creation with pre-filled date/time
        history.push(`/leads/new?scheduledStart=${start.toISOString()}&scheduledEnd=${end.toISOString()}`);
        break;
      case 'timeoff':
        // Show the time off modal
        setShowTimeOffModal(true);
        break;
    }
  };// Update local settings when they change in the settings drawer
  const handleSettingsChanged = (updatedSettings: CalendarSettingsType) => {
    setCalendarSettings(updatedSettings);
    
    // Apply min/max time to calendar view (visible hours)
    if (updatedSettings.visibleHours) {
      const calendarElement = document.querySelector('.rbc-calendar') as HTMLElement;
      if (calendarElement) {
        // This is a hacky way to update the calendar view without a full component refresh
        calendarElement.style.setProperty('--calendar-min-time', updatedSettings.visibleHours.from);
        calendarElement.style.setProperty('--calendar-max-time', updatedSettings.visibleHours.to);
      }
    }
    
    // Refresh events to apply color changes
    loadEvents();
  };
  
  // Filter events based on settings  // Debug: Log calendar settings changes
  useEffect(() => {
    // Calendar settings loaded - ready for use
  }, [calendarSettings]);

  const filteredCalendarEvents = calendarEvents.filter(event => {
    // If showDoneJobs is false and this is a completed job, hide it
    if (calendarSettings && 
        !calendarSettings.showDoneJobs && 
        event.status && 
        ['completed', 'done', 'finished'].includes(event.status.toLowerCase())) {
      return false;
    }
    return true;  });  // Slot prop getter to apply CSS classes to time slots
  const slotPropGetter = (date: Date, resourceId?: number | string) => {
    if (!calendarSettings) {
      return {};
    }

    // Check if greyout feature should be enabled
    const shouldGreyOut = shouldGreyOutNonWorkingHours(calendarSettings);
    
    if (shouldGreyOut) {
      // Check if this specific time slot is in working hours
      const isInWorkingHours = isTimeSlotInWorkingHours(date, calendarSettings);
      
      if (!isInWorkingHours) {
        return {
          className: 'non-working-hours',
          style: {
            backgroundColor: 'rgba(128, 128, 128, 0.15)',
            position: 'relative' as const,
            // Only apply to content areas, not time gutter
            borderLeft: 'none'
          }
        };
      }
    }
    
    return {};
  };

  return (
    <div className="h-full">
      <div className="bg-white rounded-lg shadow-lg p-4 h-[calc(100vh-180px)] min-h-[500px] border border-gray-100">
        <DragAndDropCalendar
          localizer={localizer}
          events={filteredCalendarEvents}
          startAccessor={(event: any) => event.start}
          endAccessor={(event: any) => event.end}
          style={{ height: '100%' }}
          selectable={true}
          onSelectEvent={handleSelectEvent}
          onDoubleClickEvent={handleDoubleClickEvent}
          onSelectSlot={handleSelectSlot}
          eventPropGetter={eventStyleGetter}
          defaultView={calendarView}
          onView={setCalendarView}
          views={['month', 'week', 'day', 'agenda']}
          components={{
            event: EventComponent,
          }}
          popup={true}
          step={30}
          timeslots={2}
          dayLayoutAlgorithm="no-overlap"
          // Apply visible hours range from settings if available
          min={calendarSettings?.visibleHours?.from ? 
               new Date(`2000-01-01T${calendarSettings.visibleHours.from}:00`) : 
               new Date(2000, 0, 1, 7, 0, 0)}
          max={calendarSettings?.visibleHours?.to ? 
               new Date(`2000-01-01T${calendarSettings.visibleHours.to}:00`) : 
               new Date(2000, 0, 1, 19, 0, 0)}          onEventDrop={handleEventDrop}
          onEventResize={handleEventResize}
          slotPropGetter={slotPropGetter}
        />
      </div>      
      {/* Event creation/edit modal - keep your existing implementation here */}
      {/* {...} */}
      
      {/* Job Quick View Modal */}
      <JobQuickViewModal 
        isOpen={showJobQuickView} 
        onClose={() => setShowJobQuickView(false)} 
        jobDetails={selectedJobDetails} 
      />      {/* Create Schedule Item Modal */}
      {selectedTimeSlot && (
        <CreateScheduleItemModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onContinue={handleCreateItemSelection}
          startTime={selectedTimeSlot.start}
          endTime={selectedTimeSlot.end}
        />
      )}

      {/* Time Off Modal */}
      {selectedTimeSlot && (
        <TimeOffModal
          isOpen={showTimeOffModal}
          onClose={() => {
            setShowTimeOffModal(false);
            setSelectedTimeSlot(null);
          }}
          onSuccess={() => {
            loadEvents(); // Reload calendar events
            setSelectedTimeSlot(null);
          }}
          selectedDate={selectedTimeSlot.start}
        />
      )}      {/* Calendar Settings Drawer */}
      <CalendarSettings 
        isOpen={showSettingsDrawer} 
        onClose={onSettingsDrawerClose || (() => {})} 
        onSettingsChanged={handleSettingsChanged}
      />

      {/* Event Details/Delete Modal */}
      {selectedEvent && (        <Modal 
          isOpen={showEventModal} 
          onClose={() => setShowEventModal(false)} 
          title="Event Details"
          size="sm"
        >
          <div className="p-4 space-y-3">
            <div>
              <h3 className="text-base font-medium text-gray-900 mb-2">
                {selectedEvent.user?.name ? 
                  selectedEvent.title.replace('Unknown User', selectedEvent.user.name) : 
                  selectedEvent.title}
              </h3>
              
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center">
                  <svg className="h-4 w-4 mr-2 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>
                    {format(new Date(selectedEvent.startTime), 'MMM d, h:mm a')} - {format(new Date(selectedEvent.endTime), 'h:mm a')}
                  </span>
                </div>
                
                {selectedEvent.user && (
                  <div className="flex items-center">
                    <svg className="h-4 w-4 mr-2 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span>{selectedEvent.user.name}</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 pt-3 border-t">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowEventModal(false)}
              >
                Close
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={async () => {
                  if (selectedEvent?.id && confirm('Are you sure you want to delete this event?')) {
                    try {
                      await handleDeleteEvent(selectedEvent.id);
                      toastService.success('Event deleted successfully');
                    } catch (error) {
                      toastService.error('Failed to delete event');
                      console.error('Error deleting event:', error);
                    }
                  }
                }}
              >
                Delete
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};