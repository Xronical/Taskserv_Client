import React, { useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import { toastService } from '../../utils/toast';
import { Card } from '../Card';
import { Input } from '../Input';
import { Button } from '../Button';
import ToggleSwitch from '../ToggleSwitch';
import TimePicker from '../TimePicker';
import { api } from '../../utils/apiConfig';
import AddressAutocomplete from '../AddressAutocomplete';
import ErrorBoundary from '../ErrorBoundary';
import { GOOGLE_PLACES_API_KEY as PLACES_API_KEY, AddressDetails } from '../../utils/googlePlacesConfig';

// Import types from types module
import { Client, Job, JobType, User, JobStatus, JOB_STATUS } from '../../types';

interface DetailsTabProps {
  job: Job | null;
  formData: {
    title: string;
    status: JobStatus;
    description: string;
    scheduledAt: string;
    scheduledTime: string;
    endTime: string;
    endDate: string;
    isAllDay: boolean;
    source: string;
    tags: string[];
    jobTypeId: number | undefined;
    userId: number | undefined;
    jobAddress: string;
    jobUnit: string;
    jobCity: string;
    jobState: string;
    jobZipCode: string;
    jobCountry: string;
    jobContactName: string;
    jobContactPhone: string;
    jobContactEmail: string;
  };
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  handleSelectChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleToggleChange: (name: string, checked: boolean) => void;
  notifyTechnician: () => void;
  jobTypes: JobType[];
  technicians: User[];
  addTag: () => void;
  removeTag: (tagToRemove: string) => void;
  newTag: string;
  setNewTag: React.Dispatch<React.SetStateAction<string>>;
}

const DetailsTab: React.FC<DetailsTabProps> = ({
  job,
  formData,
  handleInputChange,
  handleSelectChange,
  handleToggleChange,
  notifyTechnician,
  jobTypes,
  technicians,
  addTag,
  removeTag,
  newTag,
  setNewTag
}) => {
  const history = useHistory();
  const [jobSources, setJobSources] = useState<string[]>([
    'Google',
    'Referral',
    'Website',
    'Social Media',
    'Repeat Customer',
    'Phone',
    'Direct Mail',
    'Partner Referral',
    'Other'
  ]);
  // Try to fetch job sources from API on component mount
  useEffect(() => {
    const fetchJobSources = async () => {
      try {
        const response = await api.get('/job-sources');
        if (response.data && Array.isArray(response.data.data)) {
          setJobSources(response.data.data.map((source: any) => source.name));
        }
      } catch (error) {
        console.log('Using default job sources list');
      }
    };
    
    fetchJobSources();
  }, []);
    // Format client name for display
  const clientName = job?.client 
    ? job.client.name || `${job.client.firstName || ''} ${job.client.lastName || ''}`.trim() 
    : 'Unknown Client';
    
  // Handle address selection from Google Places autocomplete
  const handleAddressSelect = (addressDetails: AddressDetails) => {
    // Create synthetic events to update each field
    const fields: [string, string][] = [
      ['jobAddress', addressDetails.streetAddress],
      ['jobCity', addressDetails.city],
      ['jobState', addressDetails.state],
      ['jobZipCode', addressDetails.postalCode],
      ['jobCountry', addressDetails.country]
    ];
    
    // Update each field through the parent's handleInputChange function
    fields.forEach(([name, value]) => {
      const event = {
        target: { name, value }
      } as React.ChangeEvent<HTMLInputElement>;
      handleInputChange(event);
    });    
    toastService.info('Address fields updated from autocomplete', {
      toastId: 'address-autocomplete'
    });
  };return (
    <div className="w-full space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Client Details Panel */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
          <div className="p-3 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <h2 className="text-lg font-semibold text-gray-700">Client</h2>
              </div>
              <Button 
                variant="secondary" 
                size="sm" 
                onClick={() => job?.client?.id && history.push(`/clients/${job.client.id}`)}
                className="text-xs"
              >
                View Client
              </Button>
            </div>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Client</label>
              <div className="mt-1 text-gray-900 font-semibold">{clientName}</div>
              <div className="mt-1 text-sm text-gray-500">{job?.client?.companyName || ''}</div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact name</label>
              <input
                type="text"
                name="jobContactName"
                value={formData.jobContactName}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Contact name"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input
                type="tel"
                name="jobContactPhone"
                value={formData.jobContactPhone}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="(555) 123-4567"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                name="jobContactEmail"
                value={formData.jobContactEmail}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="email@example.com"
              />
            </div>          </div>
        </div>

        {/* Service Location Panel */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
          <div className="p-3 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-700">Location</h2>
            </div>
          </div>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-4 gap-2">
              <div className="col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <ErrorBoundary>
                  <AddressAutocomplete
                    name="jobAddress"
                    value={formData.jobAddress}
                    onChange={handleInputChange}
                    onAddressSelect={handleAddressSelect}
                    apiKey={PLACES_API_KEY}
                    placeholder="Start typing address..."
                    className="w-full"
                  />
                </ErrorBoundary>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                <input
                  type="text"
                  name="jobUnit"
                  value={formData.jobUnit}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="#"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                <input
                  type="text"
                  name="jobCity"
                  value={formData.jobCity}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="City"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                <input
                  type="text"
                  name="jobState"
                  value={formData.jobState}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="State"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ZIP</label>
                <input
                  type="text"
                  name="jobZipCode"
                  value={formData.jobZipCode}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="12345"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                <select
                  name="jobCountry"
                  value={formData.jobCountry}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select</option>
                  <option value="USA">USA</option>
                  <option value="CAN">Canada</option>
                  <option value="MEX">Mexico</option>
                </select>
              </div>
            </div>          </div>
        </div>

        {/* Job Details Panel */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
          <div className="p-3 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0H8m8 0v2a2 2 0 002 2v8a2 2 0 01-2 2H8a2 2 0 01-2-2v-8a2 2 0 012-2V6" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-700">Details</h2>
            </div>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job title</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Job title"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job type</label>
              <select
                name="jobTypeId"
                value={formData.jobTypeId || 0}
                onChange={handleSelectChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value={0}>Select type</option>
                {jobTypes.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job source</label>
              <select
                name="source"
                value={formData.source || ''}
                onChange={handleSelectChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select source</option>
                {jobSources.map((source, index) => (
                  <option key={index} value={source}>{source}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                name="description"
                value={formData.description || ''}
                onChange={handleInputChange}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Describe the work needed..."
              />
            </div>          </div>
        </div>

        {/* Schedule & Team Panel */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
          <div className="p-3 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <h2 className="text-lg font-semibold text-gray-700">Schedule & Team</h2>
            </div>
          </div>
          <div className="p-4 space-y-4">
            <div className="flex items-center">
              <label className="mr-2 text-sm font-medium text-gray-700">All-day Event</label>
              <ToggleSwitch 
                checked={formData.isAllDay}
                onChange={(checked) => handleToggleChange('isAllDay', checked)}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start</label>
              <div className="flex gap-2">
                <div className="flex-[2]">
                  <input
                    type="date"
                    name="scheduledAt"
                    value={formData.scheduledAt}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                {!formData.isAllDay && (
                  <div className="flex-[1]">
                    <TimePicker
                      name="scheduledTime"
                      value={formData.scheduledTime}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                )}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End</label>
              <div className="flex gap-2">
                <div className="flex-[2]">
                  <input
                    type="date"
                    name="endDate"
                    value={formData.endDate}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                {!formData.isAllDay && (
                  <div className="flex-[1]">
                    <TimePicker
                      name="endTime"
                      value={formData.endTime}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Team member</label>
              <div className="flex">
                <select
                  name="userId"
                  value={formData.userId || ''}
                  onChange={handleSelectChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select member</option>
                  {technicians.map(tech => (
                    <option key={tech.id} value={tech.id}>{tech.name}</option>
                  ))}
                </select>
                <button 
                  type="button" 
                  onClick={notifyTechnician}
                  className="ml-2 p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                  title="Notify Technician"
                  disabled={!formData.userId}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                  </svg>
                </button>
              </div>              {job?.assignedUser && (
                <div className="mt-2 text-sm text-gray-600">
                  Currently assigned to: {job.assignedUser.name}
                </div>
              )}
            </div>          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailsTab;
