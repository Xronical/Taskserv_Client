import React, { useState, useEffect } from 'react';
import { useParams, useHistory, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { api } from '../utils/apiConfig';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { APIError } from '../utils/apiTypes';
import { checkJobInvoice } from '../components/invoice/util-temp';
import { formatJobStatus } from '../utils/formatters';

// Import types
import { Job, Client, JobType, User, Attachment, JobStatus, JOB_STATUS } from '../types';

// Import tab components
import {
  DetailsTab,
  AttachmentsTab,
  EstimatesTab,
  TasksTab,
  EquipmentTab,
  JobItemsTab,
  PaymentsTab,
} from '../components/job';

// Local types
type TabType = 'details' | 'estimates' | 'attachments' | 'tasks' | 'equipment' | 'items' | 'payments';

interface FormState {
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
}

interface ChangeEvent extends React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> {
  target: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
}

// Component definition with explicit return type
const JobDetailsPage: React.FC = (): JSX.Element => {
  const { jobNumber } = useParams<{ jobNumber: string }>();
  const history = useHistory();
  const location = useLocation();  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  
  // Invoices state - start with null to indicate it hasn't been checked yet
  const [hasInvoice, setHasInvoice] = useState<boolean | null>(null);
  const [invoiceId, setInvoiceId] = useState<number | null>(null);
  
  // Job related state
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
  const [technicians, setTechnicians] = useState<User[]>([]);
  
  // Attachments state
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [activeAttachmentId, setActiveAttachmentId] = useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Form state with proper type initialization
  const [formData, setFormData] = useState<FormState>({
    title: '',
    status: JOB_STATUS.SUBMITTED,
    description: '',
    scheduledAt: '',
    scheduledTime: '',
    endTime: '',
    endDate: '',
    isAllDay: false,
    source: '',
    tags: [] as string[],
    jobTypeId: 0,
    userId: 0,
    // Job-specific client information
    jobAddress: '',
    jobUnit: '',
    jobCity: '',
    jobState: '',
    jobZipCode: '',
    jobCountry: '',
    jobContactName: '',
    jobContactPhone: '',
    jobContactEmail: '',
  });

  // Tag state
  const [newTag, setNewTag] = useState('');

  // Get tab from URL query parameter or default to 'details'
  const queryParams = new URLSearchParams(location.search);
  const tabFromUrl = queryParams.get('tab') as TabType | null;
  const [activeTab, setActiveTab] = useState<TabType>(tabFromUrl || 'details');

  // Add a tag
  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };
  
  // Remove a tag
  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  // Watch for form data changes
  useEffect(() => {
    console.log('Form data updated:', formData);
  }, [formData]);

  // Fetch data on component mount
  useEffect(() => {
    fetchJobData();    fetchJobTypes();
    fetchTechnicians();
  }, [jobNumber]);
  
  // Fetch attachments when tab becomes active
  useEffect(() => {
    if (activeTab === 'attachments' && jobNumber) {
      fetchAttachments();
    }
  }, [activeTab, jobNumber]);  // Check if job has an invoice
  useEffect(() => {
    const checkInvoice = async () => {
      try {
        console.log(`Checking if job #${jobNumber} has invoices...`);
        // Use the dedicated endpoint for checking job invoices
        const response = await api.get(`/jobs/number/${jobNumber}/check-invoice`);
        console.log('Invoice check response:', response.data);
        
        // Extract data safely with a fallback to an empty object
        const result = response.data?.data || {};
        
        if (result.hasInvoice) {
          console.log(`Job #${jobNumber} has invoice #${result.invoiceId}`);
          setHasInvoice(true);
          setInvoiceId(result.invoiceId);
        } else {
          console.log(`Job #${jobNumber} has no invoices (${result.invoiceCount || 0} found)`);
          setHasInvoice(false);
          setInvoiceId(null);
        }
      } catch (err) {
        console.error('Error checking job invoices:', err);
        // Fallback to the old method if the new endpoint fails
        try {
          console.log(`Falling back to original invoice check method for job #${jobNumber}...`);
          const fallbackResponse = await api.get(`/invoices?jobId=${job?.id}`);
          console.log('Fallback response:', fallbackResponse.data);
          
          const invoices = fallbackResponse.data?.data || fallbackResponse.data || [];
          
          if (Array.isArray(invoices) && invoices.length > 0) {            console.log(`Job #${jobNumber} has invoice #${invoices[0].id} (fallback method)`);
            setHasInvoice(true);
            setInvoiceId(invoices[0].id);
          } else {
            console.log(`Job #${jobNumber} has no invoices (fallback method)`);
            setHasInvoice(false);
            setInvoiceId(null);
          }
        } catch (fallbackErr) {
          console.error('Fallback invoice check also failed:', fallbackErr);
          setHasInvoice(false);
          setInvoiceId(null);
        }
      }
    };

    if (jobNumber) {
      checkInvoice();
    }
  }, [jobNumber]);

  // Fetch job data from API
  const fetchJobData = async () => {
    if (!jobNumber) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('Fetching job with number:', jobNumber);
      const response = await api.get(`/jobs/number/${jobNumber}`);
      console.log('Job API response:', response);
      
      if (!response.data) {
        throw new Error('Server response missing data field');
      }

      let jobData = response.data.data || response.data;
      console.log('Extracted job data:', jobData);
      
      if (!jobData) {
        throw new Error('No job data returned from server');
      }
      
      setJob(jobData);
      
      // Parse dates
      let scheduledDate = null;
      let endDate = null;
      try {
        scheduledDate = jobData.scheduledAt ? new Date(jobData.scheduledAt) : null;
        endDate = jobData.endTime ? new Date(jobData.endTime) : null;
      } catch (dateError) {
        console.error('Error parsing dates:', dateError);
      }

      // Initialize form data
      setFormData({
        title: jobData.title || '',
        status: jobData.status || JOB_STATUS.SUBMITTED,
        description: jobData.description || '',
        scheduledAt: scheduledDate && !isNaN(scheduledDate.getTime()) ? scheduledDate.toISOString().split('T')[0] : '',
        scheduledTime: scheduledDate && !isNaN(scheduledDate.getTime()) ? 
          scheduledDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '',
        endDate: endDate && !isNaN(endDate.getTime()) ? endDate.toISOString().split('T')[0] : '',
        endTime: endDate && !isNaN(endDate.getTime()) ? 
          endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : '',
        isAllDay: false,
        source: jobData.source || '',        tags: jobData.tags || [],
        jobTypeId: jobData.jobTypeId || 0,
        userId: jobData.userId || 0,
        jobAddress: jobData.jobAddress || '',
        jobUnit: jobData.jobUnit || '',
        jobCity: jobData.jobCity || '',
        jobState: jobData.jobState || '',
        jobZipCode: jobData.jobZipCode || '',
        jobCountry: jobData.jobCountry || '',
        jobContactName: jobData.jobContactName || (jobData.client ? (jobData.client.name || `${jobData.client.firstName || ''} ${jobData.client.lastName || ''}`.trim()) : '') || '',
        jobContactPhone: jobData.jobContactPhone || jobData.client?.phone || '',
        jobContactEmail: jobData.jobContactEmail || jobData.client?.email || '',
      });
    } catch (err) {
      const apiError = err as APIError;
      const errorMessage = apiError.message || 'Failed to load job details';
      setError(errorMessage);
      console.error('Error fetching job:', err);
    } finally {
      setIsLoading(false);
    }
  };
  // Fetch attachments from API
  const fetchAttachments = async () => {
    if (!jobNumber) return;
    
    setIsLoadingAttachments(true);
    setAttachmentError(null);
    
    try {
      const response = await api.get(`/jobs/number/${jobNumber}/attachments`);
      let attachmentData = response.data.data || response.data || [];
      console.log('Fetched attachments:', attachmentData);
      setAttachments(attachmentData);
    } catch (err) {
      const apiError = err as APIError;
      const errorMessage = apiError.message || 'Failed to load attachments';
      setAttachmentError(errorMessage);
      console.error('Error fetching attachments:', err);
    } finally {
      setIsLoadingAttachments(false);
    }
  };

  // Fetch job types for dropdown
  const fetchJobTypes = async () => {
    try {
      const response = await api.get('/job-types');
      setJobTypes(response.data.data || []);
    } catch (err) {
      console.error('Error fetching job types:', err);
    }
  };
  
  // Fetch technicians for dropdown
  const fetchTechnicians = async () => {
    try {
      const response = await api.get('/users?role=Technician');
      setTechnicians(response.data.data || []);
    } catch (err) {
      console.error('Error fetching technicians:', err);
    }
  };

  // Handle form input changes
  const handleInputChange = (e: ChangeEvent) => {
    const { name, value } = e.target;
    console.log(`Updating field "${name}" with value:`, value);
    
    if (name.startsWith('jobContact')) {
      setFormData(prev => ({
        ...prev,
        [name]: value.trim() || undefined
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };
  // Handle select dropdown changes
  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    console.log(`Updating select field "${name}" with value:`, value);
    
    // Handle different field types appropriately
    if (name === 'source') {
      // Source should remain as string
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    } else {
      // Other select fields (like jobTypeId, userId) should be numbers
      setFormData(prev => ({
        ...prev,
        [name]: value ? Number(value) : 0
      }));
    }
  };

  // Handle toggle switch changes
  const handleToggleChange = (name: string, checked: boolean) => {
    console.log(`Updating toggle "${name}" with value:`, checked);
    setFormData(prev => ({
      ...prev,
      [name]: checked
    }));
  };

  // Switch tab
  const switchTab = (tab: TabType) => {
    setActiveTab(tab);
    const newUrl = new URL(window.location.href);
    newUrl.searchParams.set('tab', tab);
    history.replace(newUrl.pathname + newUrl.search);
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    
    try {
      let scheduledDateTime = null;
      if (formData.scheduledAt) {
        scheduledDateTime = new Date(`${formData.scheduledAt}T${formData.scheduledTime || '00:00'}`);
      }
      
      let endDateTime = null;
      if (formData.endDate) {
        endDateTime = new Date(`${formData.endDate}T${formData.endTime || '00:00'}`);
      }
      
      console.log('Form data before submission:', formData);
        // Prepare the API submission payload
      const payload: Partial<Job> = {
        title: formData.title,
        status: formData.status as JobStatus,
        description: formData.description,
        scheduledAt: scheduledDateTime?.toISOString(),
        endTime: endDateTime?.toISOString(),
        jobTypeId: formData.jobTypeId || undefined,
        userId: formData.userId || undefined,
        source: formData.source || undefined,
        tags: formData.tags,
        clientId: job?.clientId,
        companyId: job?.companyId,
        priority: job?.priority || 'Medium',
        // Location fields
        jobAddress: formData.jobAddress || undefined,
        jobUnit: formData.jobUnit || undefined,
        jobCity: formData.jobCity || undefined,
        jobState: formData.jobState || undefined,
        jobZipCode: formData.jobZipCode || undefined,
        jobCountry: formData.jobCountry || undefined,
        // Contact fields
        jobContactName: formData.jobContactName || undefined,
        jobContactPhone: formData.jobContactPhone || undefined,
        jobContactEmail: formData.jobContactEmail || undefined,
      };      console.log('Payload for API submission:', payload);

      const response = await api.put(`/jobs/number/${jobNumber}`, payload);
      
      toast.success('Job updated successfully');
      
      // Update local job state
      if (response.data?.data || response.data) {
        setJob({
          ...job!,
          ...payload,
        } as Job);
      }
    } catch (err) {
      const apiError = err as APIError;
      let errorMessage = apiError.message || 'Failed to update job';
      
      if (apiError.data?.errors) {
        try {
          const validationErrors = apiError.data.errors as Record<string, string[]>;
          const errorMessages = Object.entries(validationErrors)
            .map(([field, fieldErrors]) => `${field}: ${(fieldErrors as string[]).join(', ')}`)
            .join('; ');
          errorMessage = `Validation errors: ${errorMessages}`;
        } catch (e) {
          console.error('Error parsing validation errors:', e);
        }
      }
      
      toast.error(errorMessage);
      setError(errorMessage);
      console.error('Error updating job:', err);
    } finally {
      setIsSaving(false);
    }
  };

  // Notify technician
  const notifyTechnician = async () => {
    if (!job?.assignedUser?.id) {
      toast.warning('No technician assigned to notify');
      return;
    }
    
    try {
      await api.post(`/notifications/job/number/${jobNumber}/notify-tech`);
      toast.success('Technician notified successfully');
    } catch (err) {
      const apiError = err as APIError;
      const errorMessage = apiError.message || 'Failed to notify technician';
      toast.error(errorMessage);
      console.error('Error notifying technician:', err);
    }
  };

  if (isLoading) {
    return <div className="p-6 text-center">Loading...</div>;
  }

  if (error) {
    return <div className="p-6 text-center text-red-600">{error}</div>;
  }

  const clientName = job?.client ? 
    job.client.name || `${job.client.firstName || ''} ${job.client.lastName || ''}`.trim() : 
    'Unknown Client';

  return (
    <div className="p-6">
      {/* Header Section */}
      <div className="bg-white shadow rounded-lg mb-6">
        <div className="px-6 py-5 border-b border-gray-200">
          <div className="flex justify-between items-start">
            <div className="flex-1">              <div className="flex items-center justify-between mb-3">
                <h1 className="text-2xl font-bold text-gray-900">
                  Job {job?.jobIdentifier || `#${job?.jobNumber}`} - {clientName}
                </h1>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="h-9 px-3 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:border-blue-500 focus:ring-blue-500"
                >                  {Object.values(JOB_STATUS).map(status => (
                    <option key={status} value={status}>{formatJobStatus(status)}</option>
                  ))}
                </select>
              </div>
              
              {/* Tags Section */}
              <div className="mt-4">
                <div className="flex flex-wrap gap-1.5">
                  {formData.tags.map(tag => (
                    <div key={tag} className="bg-blue-50 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-full border border-blue-100 flex items-center shadow-sm">
                      <span>{tag}</span>
                      <button
                        type="button" 
                        onClick={() => removeTag(tag)} 
                        className="ml-1.5 hover:text-blue-800"
                        aria-label="Remove tag"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex mt-2 max-w-md">
                  <Input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addTag()}
                    className="flex-grow text-sm h-8"
                  />
                  <Button 
                    type="button" 
                    variant="secondary" 
                    onClick={addTag}
                    className="ml-2 h-8 px-3 text-xs font-medium"
                  >
                    Add Tag
                  </Button>
                </div>
              </div>
            </div>            <div className="flex space-x-2 ml-4">
              <Button 
                variant="secondary" 
                className="text-sm"
                onClick={() => history.push('/jobs')}
              >
                Back to Jobs
              </Button>              {(hasInvoice === false || hasInvoice === null) && job?.status !== JOB_STATUS.CANCELLED && (
                <Button
                  variant="success"
                  className="text-sm font-bold"
                  onClick={() => history.push(`/invoices/new?jobNumber=${jobNumber}`)}
                >
                  <span className="flex items-center">
                    <i className="fas fa-file-invoice-dollar mr-1"></i> Create Invoice
                  </span>
                </Button>
              )}
              {hasInvoice === true && invoiceId && (
                <Button
                  variant="primary"
                  className="text-sm"
                  onClick={() => history.push(`/invoices/${invoiceId}`)}
                >
                  View Invoice
                </Button>
              )}
              <Button 
                variant="primary"
                className="text-sm"
                onClick={() => job?.client?.id && history.push(`/clients/${job.client.id}`)}
              >
                View Client
              </Button>
            </div>
          </div>
        </div>
        
        {/* Tab Navigation */}
        <div className="overflow-x-auto">
          <div className="flex flex-wrap md:flex-nowrap border-b border-gray-200 min-w-max md:min-w-0">
            {/* Mobile tab selection dropdown */}
            <div className="w-full block md:hidden p-2">
              <select 
                value={activeTab}
                onChange={(e) => {
                  const newTab = e.target.value as TabType;
                  switchTab(newTab);
                }}
                className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              >
                <option value="details">Details</option>
                <option value="items">Items</option>
                <option value="payments">Payments</option>
                <option value="estimates">Estimates</option>
                <option value="attachments">Attachments</option>
                <option value="tasks">Tasks</option>
                <option value="equipment">Equipment</option>
              </select>
            </div>
            
            {/* Desktop tabs */}
            <div className="hidden md:flex w-full overflow-x-auto">
              <button
                type="button"
                className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${
                  activeTab === 'details' 
                    ? 'text-blue-600 border-b-2 border-blue-500' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => switchTab('details')}
              >
                Details
              </button>
              <button
                type="button"
                className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${
                  activeTab === 'items' 
                    ? 'text-blue-600 border-b-2 border-blue-500' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => switchTab('items')}
              >
                Items
              </button>
              <button
                type="button"
                className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${
                  activeTab === 'payments' 
                    ? 'text-blue-600 border-b-2 border-blue-500' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => switchTab('payments')}
              >
                Payments
              </button>
              <button
                type="button"
                className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${
                  activeTab === 'estimates' 
                    ? 'text-blue-600 border-b-2 border-blue-500' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => switchTab('estimates')}
              >
                Estimates
              </button>
              <button
                type="button"
                className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${
                  activeTab === 'attachments' 
                    ? 'text-blue-600 border-b-2 border-blue-500' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => switchTab('attachments')}
              >
                Attachments
              </button>
              <button
                type="button"
                className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${
                  activeTab === 'tasks' 
                    ? 'text-blue-600 border-b-2 border-blue-500' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => switchTab('tasks')}
              >
                Tasks
              </button>
              <button
                type="button"
                className={`px-4 py-3 text-sm font-medium whitespace-nowrap ${
                  activeTab === 'equipment' 
                    ? 'text-blue-600 border-b-2 border-blue-500' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => switchTab('equipment')}
              >
                Equipment
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Error display */}
      {error && (
        <div className="mb-6 p-3 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Tab Content Area */}
        <div className="bg-white shadow-sm rounded-lg mb-6 overflow-hidden">
          <div className="p-6">
            {activeTab === 'details' && (
              <DetailsTab 
                job={job}
                formData={formData}
                handleInputChange={handleInputChange}
                handleSelectChange={handleSelectChange}
                handleToggleChange={handleToggleChange}
                notifyTechnician={notifyTechnician}
                jobTypes={jobTypes}
                technicians={technicians}
                addTag={addTag}
                removeTag={removeTag}
                newTag={newTag}
                setNewTag={setNewTag}
              />
            )}
              {activeTab === 'estimates' && (
              <EstimatesTab jobNumber={jobNumber} />
            )}
            
            {activeTab === 'attachments' && (
              <AttachmentsTab
                jobNumber={jobNumber}
                attachments={attachments}
                isLoadingAttachments={isLoadingAttachments}
                isUploading={isUploading}
                attachmentError={attachmentError}
                activeAttachmentId={activeAttachmentId}
                showDeleteConfirm={showDeleteConfirm}
                setAttachments={setAttachments}
                setIsUploading={setIsUploading}
                setAttachmentError={setAttachmentError}
                setActiveAttachmentId={setActiveAttachmentId}
                setShowDeleteConfirm={setShowDeleteConfirm}
                fetchAttachments={fetchAttachments}
              />
            )}
            
            {activeTab === 'tasks' && (
              <TasksTab />
            )}
            
            {activeTab === 'equipment' && (
              <EquipmentTab />
            )}
              {activeTab === 'items' && job && (
              <JobItemsTab jobId={job.id} />
            )}
            
            {activeTab === 'payments' && job && (
              <PaymentsTab jobId={job.id} job={job} />
            )}
          </div>
        </div>
        
        {/* Bottom Save Button Bar */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-10">
          <div className="max-w-7xl mx-auto flex justify-between items-center p-4">
            <div className="text-sm text-gray-500">
              {isSaving ? 'Saving changes...' : ''}
            </div>
            <div className="flex space-x-3">
              <Button 
                type="button" 
                variant="secondary"
                onClick={() => history.push('/jobs')}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                variant="primary"
                disabled={isSaving}
                className="min-w-[120px]"
              >
                {isSaving ? (
                  <div className="flex items-center justify-center">
                    <div className="w-4 h-4 mr-2 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                    Saving...
                  </div>
                ) : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default JobDetailsPage;