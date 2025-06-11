import React, { useState, useEffect, useCallback } from 'react';
import { calendarSettingsAPI } from '../utils/apiConfig';
import { toastService } from '../utils/toast';
import { 
  CalendarSettings as CalendarSettingsType,
  DaySettings,
  DAYS_OF_WEEK,
  COLOR_BY_OPTIONS,
  SCHEDULE_FORMAT_PLACEHOLDERS
} from '../types/calendarSettings';
import { Button } from './Button';
import { Input } from './Input';
import TimePicker from './TimePicker';
import { ToggleSwitch } from './ToggleSwitch';
import { LoadingSpinner } from './LoadingSpinner';

interface CalendarSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsChanged?: (settings: CalendarSettingsType) => void;
}

const CalendarSettings: React.FC<CalendarSettingsProps> = ({ isOpen, onClose, onSettingsChanged }) => {
  const [settings, setSettings] = useState<CalendarSettingsType | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [alwaysOpen, setAlwaysOpen] = useState<boolean>(false);

  // Load calendar settings
  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      const response = await calendarSettingsAPI.getSettings();
      const fetchedSettings = response.data;
      
      setSettings(fetchedSettings);
      
      // Check if all days have 24/7 settings, which indicates "Always Open"
      const isAlwaysOpen = Object.values(fetchedSettings.daySettings as Record<string, DaySettings>).every(
        day => day.working && day.start === '00:00' && day.end === '23:59'
      );
      setAlwaysOpen(isAlwaysOpen);
    } catch (error) {
      console.error('Error loading calendar settings:', error);
      toastService.error('Failed to load calendar settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadSettings();
    }
  }, [isOpen, loadSettings]);

  // Handle day settings change
  const handleDaySettingChange = (day: string, field: keyof DaySettings, value: any) => {
    if (!settings) return;
    
    setSettings(prev => {
      if (!prev) return prev;
      
      return {
        ...prev,
        daySettings: {
          ...prev.daySettings,
          [day]: {
            ...prev.daySettings[day],
            [field]: value
          }
        }
      };
    });
  };

  // Handle visible hours change
  const handleVisibleHoursChange = (field: 'from' | 'to', value: string) => {
    if (!settings) return;
    
    setSettings(prev => {
      if (!prev) return prev;
      
      return {
        ...prev,
        visibleHours: {
          ...prev.visibleHours,
          [field]: value
        }
      };
    });
  };

  // Handle toggling "Always Open"
  const handleAlwaysOpenToggle = () => {
    if (!settings) return;
    
    const newAlwaysOpen = !alwaysOpen;
    setAlwaysOpen(newAlwaysOpen);
    
    if (newAlwaysOpen) {
      // Set all days to open 24/7
      const allDays247 = DAYS_OF_WEEK.reduce((acc, { key }) => ({
        ...acc,
        [key]: { working: true, start: '00:00', end: '23:59' }
      }), {});
      
      setSettings(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          daySettings: allDays247
        };
      });
    }
  };

  // Handle inserting template placeholder
  const insertPlaceholder = (placeholder: string) => {
    if (!settings) return;
    
    const textarea = document.getElementById('scheduleFormat') as HTMLTextAreaElement;
    if (!textarea) return;
    
    const cursorPos = textarea.selectionStart;
    const textBefore = textarea.value.substring(0, cursorPos);
    const textAfter = textarea.value.substring(cursorPos);
    
    const newValue = `${textBefore}${placeholder}${textAfter}`;
    
    setSettings(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        scheduleFormat: newValue
      };
    });
    
    // Set cursor position after inserted placeholder
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(cursorPos + placeholder.length, cursorPos + placeholder.length);
    }, 0);
  };

  // Save settings
  const saveSettings = async () => {
    if (!settings) return;
    
    try {
      setSaving(true);
      await calendarSettingsAPI.updateSettings(settings);
      toastService.success('Calendar settings saved successfully');
      
      if (onSettingsChanged) {
        onSettingsChanged(settings);
      }
      
      onClose();
    } catch (error) {
      console.error('Error saving calendar settings:', error);
      toastService.error('Failed to save calendar settings');
    } finally {
      setSaving(false);
    }
  };

  // Generate time options for dropdowns
  const generateTimeOptions = () => {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      const hourStr = hour.toString().padStart(2, '0');
      options.push(`${hourStr}:00`);
      options.push(`${hourStr}:30`);
    }
    return options;
  };

  const timeOptions = generateTimeOptions();

  // If drawer is closed, don't render anything
  if (!isOpen) return null;  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div className="absolute inset-y-0 right-0 w-[420px] max-w-full bg-white shadow-2xl transform transition-all duration-300 ease-out">
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-200 flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-blue-100 rounded-lg">
                <svg className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Calendar Settings</h2>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>            {/* Content */}
          <div className="flex-1 overflow-y-auto bg-gray-50">
            {loading ? (
              <div className="flex flex-col justify-center items-center h-full space-y-3">
                <LoadingSpinner />
                <p className="text-gray-500 text-sm">Loading calendar settings...</p>
              </div>
            ) : settings ? (
              <div className="p-4 space-y-4">
                {/* Business Hours Section */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center space-x-2 mb-4">
                    <div className="p-1.5 bg-green-100 rounded-lg">
                      <svg className="h-4 w-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="text-base font-semibold text-gray-900">Business Hours</h3>
                  </div>
                  
                  <div className="mb-4">
                    <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg border border-amber-200">
                      <div className="flex items-center space-x-2">
                        <div className="p-1 bg-amber-100 rounded">
                          <svg className="h-3 w-3 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-amber-900">Always Open (24/7)</p>
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={alwaysOpen}
                        onChange={handleAlwaysOpenToggle}
                        id="alwaysOpen"
                      />
                    </div>                  </div>
                  
                  <div className="space-y-2">
                    {DAYS_OF_WEEK.map(({ key, label }) => {
                      const isWorkingDay = settings.daySettings[key]?.working || false;
                      return (
                        <div 
                          key={key} 
                          className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                            isWorkingDay && !alwaysOpen 
                              ? 'border-green-200 bg-green-50' 
                              : alwaysOpen 
                              ? 'border-blue-200 bg-blue-50' 
                              : 'border-gray-200 bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <ToggleSwitch
                              checked={isWorkingDay}
                              onChange={(checked) => handleDaySettingChange(key, 'working', checked)}
                              disabled={alwaysOpen}
                              id={`day-${key}`}
                            />                            <label htmlFor={`day-${key}`} className="text-xs font-medium text-gray-900 min-w-[55px]">
                              {label}
                            </label>
                          </div>                          <div className="flex items-center space-x-2">                            <TimePicker
                              value={settings.daySettings[key]?.start || '08:00'}
                              onChange={(e) => handleDaySettingChange(key, 'start', e.target.value)}
                              disabled={alwaysOpen || !isWorkingDay}
                              className="w-20 text-[10px] px-1 py-1 mb-0"
                            />
                            <span className="text-gray-400 text-sm">→</span>
                            <TimePicker
                              value={settings.daySettings[key]?.end || '17:00'}
                              onChange={(e) => handleDaySettingChange(key, 'end', e.target.value)}
                              disabled={alwaysOpen || !isWorkingDay}
                              className="w-20 text-[10px] px-1 py-1 mb-0"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>                
                {/* Display Settings Section */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center space-x-2 mb-4">
                    <div className="p-1.5 bg-purple-100 rounded-lg">
                      <svg className="h-4 w-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    </div>
                    <h3 className="text-base font-semibold text-gray-900">Display Settings</h3>
                  </div>

                  {/* Visible Hour Range */}
                  <div className="mb-4">
                    <label className="text-sm font-medium text-gray-900 mb-2 block">Visible Hour Range</label>
                    
                    <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <select
                          value={settings.visibleHours.from}
                          onChange={(e) => handleVisibleHoursChange('from', e.target.value)}
                          className="block w-full px-2 py-1.5 bg-white border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          {timeOptions.map(time => (
                            <option key={`from-${time}`} value={time}>{time}</option>
                          ))}
                        </select>
                      </div>
                      
                      <div className="flex-1">
                        <select
                          value={settings.visibleHours.to}
                          onChange={(e) => handleVisibleHoursChange('to', e.target.value)}
                          className="block w-full px-2 py-1.5 bg-white border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          {timeOptions.map(time => (
                            <option key={`to-${time}`} value={time}>{time}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Show Done Jobs */}
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="p-1 bg-gray-200 rounded">
                          <svg className="h-3 w-3 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <p className="text-sm font-medium text-gray-900">Show Completed Jobs</p>
                      </div>
                      <ToggleSwitch
                        checked={settings.showDoneJobs}
                        onChange={(checked) => setSettings(prev => prev ? {...prev, showDoneJobs: checked} : prev)}
                        id="showDoneJobs"
                      />
                    </div>
                  </div>
                </div>                
                {/* Appearance Section */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center space-x-2 mb-4">
                    <div className="p-1.5 bg-indigo-100 rounded-lg">
                      <svg className="h-4 w-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM21 5a2 2 0 00-2-2h-4a2 2 0 00-2 2v12a4 4 0 004 4h4a2 2 0 002-2V5z" />
                      </svg>
                    </div>
                    <h3 className="text-base font-semibold text-gray-900">Appearance</h3>
                  </div>

                  {/* Color Selection */}
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Color appointments by
                    </label>
                    <select
                      value={settings.colorBy}
                      onChange={(e) => setSettings(prev => prev ? {...prev, colorBy: e.target.value} : prev)}
                      className="block w-full px-2 py-1.5 bg-white border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      {COLOR_BY_OPTIONS.map(option => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>
                </div>                
                {/* Schedule Template Section */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <div className="flex items-center space-x-2 mb-4">
                    <div className="p-1.5 bg-orange-100 rounded-lg">
                      <svg className="h-4 w-4 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <h3 className="text-base font-semibold text-gray-900">Schedule Template</h3>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <textarea
                        id="scheduleFormat"
                        value={settings.scheduleFormat}
                        onChange={(e) => setSettings(prev => prev ? {...prev, scheduleFormat: e.target.value} : prev)}
                        className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
                        rows={2}
                        placeholder="Enter your custom format template..."
                      />
                    </div>                    <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-xs font-medium text-blue-900 mb-2">Available placeholders:</p>
                      <div className="flex flex-wrap gap-1">
                        {SCHEDULE_FORMAT_PLACEHOLDERS.map(placeholder => (
                          <button
                            key={placeholder.key}
                            onClick={() => insertPlaceholder(placeholder.template)}
                            className="inline-flex items-center px-2 py-1 text-xs bg-white hover:bg-blue-100 rounded-md text-blue-700 border border-blue-200 hover:border-blue-300 transition-colors"
                            title={`Insert ${placeholder.template}`}
                          >
                            {placeholder.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>              </div>
            ) : (
              <div className="flex flex-col justify-center items-center h-full space-y-3">
                <div className="p-3 bg-red-100 rounded-full">
                  <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-gray-900 font-medium text-sm">Failed to load calendar settings</p>
                  <p className="text-gray-500 text-xs">Please try refreshing the page</p>
                </div>
              </div>
            )}
          </div>
            {/* Footer */}
          <div className="px-4 py-3 bg-white border-t border-gray-200 flex justify-between items-center">
            <div className="text-xs text-gray-500">
              Changes will take effect immediately
            </div>
            <div className="flex space-x-2">
              <Button 
                variant="secondary" 
                size="sm"
                onClick={onClose}
                disabled={saving}
                className="px-4 text-xs"
              >
                Cancel
              </Button>
              <Button 
                variant="primary" 
                size="sm"
                onClick={saveSettings}
                loading={saving}
                disabled={loading || !settings}
                className="px-4 text-xs"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarSettings;
