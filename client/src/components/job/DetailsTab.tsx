import React, { useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Card } from '../Card';
import { Input } from '../Input';
import { Button } from '../Button';
import ToggleSwitch from '../ToggleSwitch';
import { api } from '../../utils/apiConfig';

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

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Left column */}
      <div>
        {/* Client Info Card - Now with editable job-specific fields */}
        <Card className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Job Location & Contact</h2>
            <div className="flex space-x-2">
              <Button 
                variant="secondary" 
                size="sm" 
                onClick={() => job?.client?.id && history.push(`/clients/${job.client.id}`)}
              >
                View Client
              </Button>
              <button 
                type="button"
                onClick={() => {
                  // Reset to client's default information
                  if (job?.client) {
                    const defaultClientName = job.client.name || 
                      `${job.client.firstName || ''} ${job.client.lastName || ''}`.trim();
                        
                    const resetEvent = {
                      target: {
                        name: 'jobAddress',
                        value: job.client?.address || ''
                      }
                    } as React.ChangeEvent<HTMLInputElement>;
                    handleInputChange(resetEvent);
                    
                    // Similar approach for other fields - simulating input events
                    // This could be refactored to a more elegant solution with a formData setter function
                    const fields = [
                      ['jobAddress', job.client?.address || ''],
                      ['jobUnit', job.client?.unit || ''],
                      ['jobCity', job.client?.city || ''],
                      ['jobState', job.client?.state || ''],
                      ['jobZipCode', job.client?.zipCode || ''],
                      ['jobCountry', job.client?.country || ''],
                      ['jobContactName', defaultClientName || ''],
                      ['jobContactPhone', job.client?.phone || ''],
                      ['jobContactEmail', job.client?.email || '']
                    ];
                    
                    fields.forEach(([name, value]) => {
                      const event = {
                        target: { name, value }
                      } as React.ChangeEvent<HTMLInputElement>;
                      handleInputChange(event);
                    });
                    
                    toast.info('Job location reset to client default information');
                  } else {
                    toast.warning('No client information available to reset to');
                  }
                }}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Reset to Client Default
              </button>
            </div>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Client</label>
              <div className="mt-1 text-gray-900 font-semibold">{clientName}</div>
              <div className="mt-1 text-sm text-gray-500">{job?.client?.companyName || ''}</div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Contact Name</label>
                <Input
                  type="text"
                  name="jobContactName"
                  value={formData.jobContactName}
                  onChange={handleInputChange}
                  className="mt-1 w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Contact Phone</label>
                <Input
                  type="tel"
                  name="jobContactPhone"
                  value={formData.jobContactPhone}
                  onChange={handleInputChange}
                  className="mt-1 w-full"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700">Contact Email</label>
              <Input
                type="email"
                name="jobContactEmail"
                value={formData.jobContactEmail}
                onChange={handleInputChange}
                className="mt-1 w-full"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700">Address</label>
              <Input
                type="text"
                name="jobAddress"
                value={formData.jobAddress}
                onChange={handleInputChange}
                placeholder="Street Address"
                className="mt-1 w-full"
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Unit/Apt/Suite</label>
                <Input
                  type="text"
                  name="jobUnit"
                  value={formData.jobUnit}
                  onChange={handleInputChange}
                  className="mt-1 w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">City</label>
                <Input
                  type="text"
                  name="jobCity"
                  value={formData.jobCity}
                  onChange={handleInputChange}
                  className="mt-1 w-full"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">State/Province</label>
                <Input
                  type="text"
                  name="jobState"
                  value={formData.jobState}
                  onChange={handleInputChange}
                  className="mt-1 w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Zip/Postal Code</label>
                <Input
                  type="text"
                  name="jobZipCode"
                  value={formData.jobZipCode}
                  onChange={handleInputChange}
                  className="mt-1 w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Country</label>
                <Input
                  type="text"
                  name="jobCountry"
                  value={formData.jobCountry}
                  onChange={handleInputChange}
                  className="mt-1 w-full"
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Job Information Card */}
        <Card className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Job Information</h2>
          </div>
          
          <div className="space-y-4">            <div>
              <label className="block text-sm font-medium text-gray-700">Job Title</label>
              <Input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                className="mt-1 w-full"
              />
            </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Job Type</label>
                <select
                  name="jobTypeId"
                  value={formData.jobTypeId || 0}
                  onChange={handleSelectChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value={0}>Select Job Type</option>
                  {jobTypes.map(type => (
                    <option key={type.id} value={type.id}>{type.name}</option>
                  ))}
                </select>
              </div>              <div>
                <label className="block text-sm font-medium text-gray-700">Job Source</label>
                <select
                  name="source"
                  value={formData.source || ''}
                  onChange={handleSelectChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value="">Select Job Source</option>
                  {jobSources.map((source, index) => (
                    <option key={index} value={source}>{source}</option>
                  ))}
                </select>
              </div>
            </div>
              <div>
              <label className="block text-sm font-medium text-gray-700">Description</label>              <textarea
                name="description"
                value={formData.description || ''}
                onChange={handleInputChange}
                rows={4}
                className="mt-1 block w-full rounded-md border border-gray-300 bg-white shadow-sm focus:border-blue-500 focus:ring-blue-500 p-2"
              />
            </div>
          </div>
        </Card>
      </div>
      
      {/* Right column */}
      <div>
        {/* Schedule Card moved from left column */}
        <Card className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Schedule</h2>
          </div>
          
          <div className="space-y-4">                
            <div className="flex items-center">
              <label className="mr-2 text-sm font-medium text-gray-700">All-day Event</label>
              <ToggleSwitch 
                checked={formData.isAllDay}
                onChange={(checked) => handleToggleChange('isAllDay', checked)}
              />
            </div>
            
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">                  
              <div>
                <label className="block text-sm font-medium text-gray-700">Start Date</label>                  
                <input
                  type="date"
                  name="scheduledAt"
                  value={formData.scheduledAt}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              
              {!formData.isAllDay && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Start Time</label>
                  <input
                    type="time"
                    name="scheduledTime"
                    value={formData.scheduledTime}
                    onChange={handleInputChange}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">End Date</label>
                <input
                  type="date"
                  name="endDate"
                  value={formData.endDate}
                  onChange={handleInputChange}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              
              {!formData.isAllDay && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">End Time</label>
                  <input
                    type="time"
                    name="endTime"
                    value={formData.endTime}
                    onChange={handleInputChange}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Team Card stays at the bottom of right column */}
        <Card className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Team</h2>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Assigned Technician</label>
              <div className="mt-1 flex">
                <select
                  name="userId"
                  value={formData.userId || ''}
                  onChange={handleSelectChange}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value="">-- Assign Technician --</option>
                  {technicians.map(tech => (
                    <option key={tech.id} value={tech.id}>{tech.name}</option>
                  ))}
                </select>
                <button 
                  type="button" 
                  onClick={notifyTechnician}
                  className="ml-2 p-2 text-blue-600 hover:text-blue-800"
                  title="Notify Technician"
                  disabled={!formData.userId}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                  </svg>
                </button>
              </div>
              {job?.assignedUser && (
                <div className="mt-2 text-sm text-gray-600">
                  Currently assigned to: {job.assignedUser.name}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DetailsTab;
