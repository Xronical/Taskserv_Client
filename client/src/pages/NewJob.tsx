import React, { useState, useEffect, useRef } from 'react';
import { useHistory } from 'react-router-dom';
import { toast } from 'react-toastify';
import { api } from '../utils/apiConfig';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import DatePicker from '../components/DatePicker';
import TimePicker from '../components/TimePicker';
import ToggleSwitch from '../components/ToggleSwitch';
import AutocompleteInput from '../components/AutocompleteInput';
import { formatPhoneNumber, validateEmail, validatePhoneNumber } from '../utils/formatters';

// Types
interface Client {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  unit?: string;
  city?: string;
  state?: string; // Maps to region in UI
  zipCode?: string; // Maps to postalCode in UI
  country?: string;
}

interface ClientSuggestion {
  id: number;
  name: string;
  displayText: string;
}

interface JobType {
  id: number;
  name: string;
}

interface User {
  id: number;
  name: string;
}

interface JobFormState {
  // Client Details
  clientName: string;
  companyName: string;
  phone: string;
  phoneExt: string;
  email: string;
  
  // Service Location
  address: string;
  unit: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  
  // Job Details
  jobTypeId: number | null;
  jobSource: string;
  description: string;
  
  // Schedule
  scheduled: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  allDayEvent: boolean;
  assignedUserIds: number[];
}

// Job Source Options - default fallback values
const DEFAULT_JOB_SOURCE_OPTIONS = [
  'Google',
  'Referral', 
  'Website',
  'Social Media',
  'Repeat Customer',
  'Phone',
  'Direct Mail',
  'Partner Referral',
  'Other'
];

const NewJobPage: React.FC = () => {
  const history = useHistory();
  // Current date formatted as YYYY-MM-DD
  const today = new Date().toISOString().split('T')[0];
  
  // Form state
  const [formState, setFormState] = useState<JobFormState>({
    clientName: '',
    companyName: '',
    phone: '',
    phoneExt: '',
    email: '',
    address: '',
    unit: '',
    city: '',
    region: '',
    postalCode: '',
    country: '',
    jobTypeId: null,
    jobSource: '',
    description: '',
    scheduled: true,
    startDate: today,
    startTime: '09:00',
    endDate: today,
    endTime: '10:00',
    allDayEvent: false,
    assignedUserIds: [],
  });
  
  // Loading states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSearchingClients, setIsSearchingClients] = useState(false);
    // Data states
  const [clientSuggestions, setClientSuggestions] = useState<ClientSuggestion[]>([]);
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
  const [jobSources, setJobSources] = useState<string[]>(DEFAULT_JOB_SOURCE_OPTIONS);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  
  // UI states
  const [showClientSuggestions, setShowClientSuggestions] = useState(false);
  const clientNameRef = useRef<HTMLDivElement>(null);  // State to track if form has been modified
  const [formModified, setFormModified] = useState(false);

  // Add confirmation when navigating away with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (formModified) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [formModified]);
  // Mark form as modified when changes are made
  useEffect(() => {
    if (
      formState.clientName ||
      formState.companyName ||
      formState.phone ||
      formState.email ||
      formState.address ||
      formState.description ||
      formState.jobSource ||
      formState.jobTypeId !== null
    ) {
      setFormModified(true);
    }
  }, [formState]);
    // Fetch job types and technicians on component mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch job types from the API
        const jobTypesResponse = await api.get('/job-types');
        if (jobTypesResponse.data && Array.isArray(jobTypesResponse.data.data)) {
          setJobTypes(jobTypesResponse.data.data);
        } else {
          // Fallback to mock data if API call fails
          const mockJobTypes = [
            { id: 1, name: 'Repair' },
            { id: 2, name: 'Installation' },
            { id: 3, name: 'Maintenance' },
            { id: 4, name: 'Consultation' },
          ];
          setJobTypes(mockJobTypes);
        }
        
        // Try to fetch job sources if endpoint exists
        try {
          const sourcesResponse = await api.get('/job-sources');
          if (sourcesResponse.data && Array.isArray(sourcesResponse.data.data)) {
            // If we get sources from the API, use them
            const sourcesList = sourcesResponse.data.data.map((source: any) => source.name);
            setJobSources(sourcesList);
          }
        } catch (sourceError) {
          // If the endpoint doesn't exist or there's an error, use the defaults
          console.log("Using default job sources");
        }
        
        // Fetch technicians
        const techResponse = await api.get('/users?role=Technician');
        if (techResponse.data && Array.isArray(techResponse.data.data)) {
          setTechnicians(techResponse.data.data);
        }
      } catch (error) {
        console.error("Error fetching form data:", error);
        toast.error("Failed to load form data");
        
        // Set fallback job types
        const fallbackJobTypes = [
          { id: 1, name: 'Repair' },
          { id: 2, name: 'Installation' },
          { id: 3, name: 'Maintenance' },
          { id: 4, name: 'Consultation' },
        ];
        setJobTypes(fallbackJobTypes);
      }
    };
    
    fetchData();  }, []);  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (clientNameRef.current && !clientNameRef.current.contains(event.target as Node)) {
        setShowClientSuggestions(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  
  // Handle client name input change with debounce
  const handleClientNameChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormState(prev => ({ ...prev, clientName: value }));
    
    // Clear selected client when search term changes
    if (selectedClient && selectedClient.name !== value) {
      setSelectedClient(null);
    }
    
    // Skip search if less than 2 characters
    if (value.length < 2) {
      setClientSuggestions([]);
      return;
    }
    
    setIsSearchingClients(true);
    
    try {
      // Search for clients matching the input
      // Using q parameter as specified in the server controller
      const response = await api.get(`/clients?q=${encodeURIComponent(value)}`);
      if (response.data && Array.isArray(response.data.data)) {
        const suggestions = response.data.data.map((client: Client) => ({
          id: client.id,
          name: client.name,
          displayText: client.address 
            ? `${client.name} (${client.address}${client.city ? `, ${client.city}` : ''})`
            : client.name
        }));
        setClientSuggestions(suggestions);
      }
    } catch (error) {
      console.error("Error searching clients:", error);
      // Fall back to getting all clients if search endpoint fails
      try {
        const fallbackResponse = await api.get('/clients');
        if (fallbackResponse.data && Array.isArray(fallbackResponse.data.data)) {
          const allClients = fallbackResponse.data.data;
          // Filter clients on the client side
          const filteredClients = allClients.filter(
            (client: Client) => client.name.toLowerCase().includes(value.toLowerCase())
          );
          const suggestions = filteredClients.map((client: Client) => ({
            id: client.id,
            name: client.name,
            displayText: client.address 
              ? `${client.name} (${client.address}${client.city ? `, ${client.city}` : ''})`
              : client.name
          }));
          setClientSuggestions(suggestions);
        }
      } catch (fallbackError) {
        console.error("Fallback client search failed:", fallbackError);
        setClientSuggestions([]);
      }
    } finally {
      setIsSearchingClients(false);
    }
  };
  
  // Handle client selection from suggestions
  const handleClientSelect = async (clientId: number) => {
    try {
      const response = await api.get(`/clients/${clientId}`);
      if (response.data) {
        const client = response.data;
        setSelectedClient(client);
        
        // Update the form fields with client data
        setFormState(prev => ({
          ...prev,
          clientName: client.name || '',
          companyName: client.company?.name || '',
          phone: client.phone || '',
          email: client.email || '',
          address: client.address || '',
          unit: client.unit || '',
          city: client.city || '',
          region: client.state || '', // Map state from API to region in UI
          postalCode: client.zipCode || '', // Map zipCode from API to postalCode in UI
          country: client.country || '',
        }));
        
        setShowClientSuggestions(false);
      }
    } catch (error) {
      console.error("Error fetching client details:", error);
      toast.error("Failed to load client details");
    }
  };
    // Handle input changes for all form fields
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Special handling for phone number formatting
    if (name === 'phone') {
      setFormState(prev => ({ ...prev, [name]: formatPhoneNumber(value) }));
    } else {
      setFormState(prev => ({ ...prev, [name]: value }));
    }
  };
  
  // Handle checkbox changes
  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormState(prev => ({ ...prev, [name]: checked }));
  };
  
  // Handle job type selection
  const handleJobTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setFormState(prev => ({ 
      ...prev, 
      jobTypeId: value ? parseInt(value) : null 
    }));
  };
  
  // Handle job source selection
  const handleJobSourceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setFormState(prev => ({ 
      ...prev, 
      jobSource: value 
    }));
  };
  
  // Handle scheduled toggle
  const handleScheduledToggle = (checked: boolean) => {
    setFormState(prev => ({ ...prev, scheduled: checked }));
  };
    // Handle technician selection
  const handleTechnicianChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (!value) {
      // If empty value, clear the assigned users
      setFormState(prev => ({ ...prev, assignedUserIds: [] }));
      return;
    }
    
    const techId = parseInt(value);
    if (isNaN(techId)) return;
    
    // Replace the current assignee with the new one (single selection for now)
    setFormState(prev => ({ ...prev, assignedUserIds: [techId] }));
  };  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
      // Form validation
    if (!formState.clientName.trim()) {
      toast.error("Client name is required");
      return;
    }

    // Validate job source
    if (!formState.jobSource.trim()) {
      toast.error("Job source is required");
      return;
    }

    // Validate email if provided
    if (formState.email && !validateEmail(formState.email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    // Validate phone if provided
    if (formState.phone && !validatePhoneNumber(formState.phone)) {
      toast.error("Please enter a valid phone number");
      return;
    }

    // For scheduled jobs, validate date and time
    if (formState.scheduled) {
      if (!formState.startDate) {
        toast.error("Start date is required for scheduled jobs");
        return;
      }
      
      if (!formState.allDayEvent && !formState.startTime) {
        toast.error("Start time is required for scheduled jobs");
        return;
      }
    }
    
    setIsSubmitting(true);
    
    try {
      let clientId = selectedClient?.id;
      
      // If no client is selected, create a new one
      if (!clientId) {
        try {
          // Split name into first and last name if possible (for backend processing)
          const nameParts = formState.clientName.trim().split(' ');
          let firstName = '', lastName = '';
          
          if (nameParts.length > 1) {
            firstName = nameParts[0];
            lastName = nameParts.slice(1).join(' ');
          } else {
            firstName = formState.clientName;
          }
          
          const clientPayload = {
            name: formState.clientName,
            firstName, // Backend can use this for processing
            lastName,  // Backend can use this for processing
            email: formState.email || undefined,
            phone: formState.phone || undefined,
            address: formState.address || undefined,
            unit: formState.unit || undefined,
            city: formState.city || undefined,
            state: formState.region || undefined,
            zipCode: formState.postalCode || undefined,
            country: formState.country || undefined
          };
          
          // Verify authentication token before proceeding
          const token = localStorage.getItem('token');
          if (!token) {
            throw new Error("Authentication token missing - Please login again");
          }
          
          // Log additional debugging information
          console.log('Creating client with payload:', JSON.stringify(clientPayload, null, 2));
          
          // Make sure all required fields are present in expected format
          const validatedPayload = {
            name: clientPayload.name,
            email: clientPayload.email,
            phone: clientPayload.phone,
            address: clientPayload.address,
            unit: clientPayload.unit,
            city: clientPayload.city,
            state: clientPayload.state,
            zipCode: clientPayload.zipCode,
            country: clientPayload.country
          };
          
          // Attempt to create the client
          const clientResponse = await api.post('/clients', validatedPayload);
            // Log the response for debugging
          console.log('Client creation response:', clientResponse);
          
          // Check for successful response in the expected format
          if (clientResponse.data && clientResponse.data.status === 'success' && clientResponse.data.data && clientResponse.data.data.id) {
            // Extract client ID from the nested data property
            clientId = clientResponse.data.data.id;
            toast.success("New client created");
          } else if (clientResponse.data && clientResponse.data.id) {
            // Handle alternative response format
            clientId = clientResponse.data.id;
            toast.success("New client created");
          } else {
            console.error('Unexpected client response format:', clientResponse.data);
            throw new Error("Failed to create client: Unexpected server response format");
          }
        } catch (clientError: any) {
          console.error("Error creating client:", clientError);
          // Extract the most specific error message possible
          const errorMsg = clientError?.response?.data?.message || 
                           clientError?.response?.data?.error ||
                           (clientError instanceof Error ? clientError.message : "Unknown error");
          throw new Error(`Failed to create client: ${errorMsg}`);
        }
      }
        // Format date and time for the API
      let scheduledAt = undefined;
      if (formState.scheduled) {
        try {
          if (formState.allDayEvent) {
            // For all-day events, set time to start of day
            const date = new Date(`${formState.startDate}T00:00:00`);
            scheduledAt = date.toISOString();
          } else {
            const date = new Date(`${formState.startDate}T${formState.startTime}:00`);
            scheduledAt = date.toISOString();
          }
        } catch (err) {
          console.error("Error formatting date:", err);
          toast.error("Invalid date format. Please check your date and time inputs.");
          setIsSubmitting(false);
          return;
        }
      }
        // Generate a meaningful title
      let title = `${formState.clientName}`;
      if (formState.jobTypeId) {
        const jobType = jobTypes.find(type => type.id === formState.jobTypeId);
        if (jobType) {
          title = `${jobType.name} for ${formState.clientName}`;
        }
      }      // Prepare the job payload
      const jobPayload = {
        title,
        description: formState.description || '',  // Ensure description is at least an empty string
        clientId,
        jobTypeId: formState.jobTypeId || null,  // Send null explicitly if not provided
        userId: formState.assignedUserIds.length > 0 ? formState.assignedUserIds[0] : null, // Send null explicitly
        scheduledAt: formState.scheduled ? scheduledAt : undefined,
        // Use a valid JobStatus enum value - 'Unscheduled' if not scheduled, otherwise 'Submitted'
        status: formState.scheduled ? 'Submitted' : 'Unscheduled',
        // Add job-specific location fields
        jobAddress: formState.address || null,
        jobUnit: formState.unit || null,
        jobCity: formState.city || null,
        jobState: formState.region || null,
        jobZipCode: formState.postalCode || null,
        jobCountry: formState.country || null,        // Add job-specific contact fields
        jobContactName: formState.clientName || undefined,
        jobContactPhone: formState.phone || undefined,
        jobContactEmail: formState.email || undefined,
        source: formState.jobSource || undefined
      };
      
      // Create the job
      try {
        // Validate clientId before proceeding
        if (!clientId) {
          throw new Error("Client ID is required but was not obtained");
        }
        
        // Log the job payload for debugging
        console.log('Creating job with payload:', JSON.stringify(jobPayload, null, 2));
          const jobResponse = await api.post('/jobs', jobPayload);
        // Log the job response for debugging
        console.log('Job creation response:', jobResponse);
        
        if (jobResponse.data && (jobResponse.data.id || (jobResponse.data.data && jobResponse.data.data.id))) {
          // Only show one success message for the whole operation
          toast.success("Job created successfully");
          
          // Redirect after a short delay to ensure toast is visible
          setTimeout(() => {
            history.push('/jobs');
          }, 1000);
        } else {
          console.error('Unexpected job response format:', jobResponse.data);
          throw new Error("Failed to create job: Unexpected server response format");
        }} catch (error: any) {
        console.error("Error creating job:", error);
        
        // Extract the most specific error message possible
        let errorMsg = "Error creating job";
        
        if (error?.response?.data?.errors) {
          // Handle Zod validation errors
          const validationErrors = error.response.data.errors;
          
          // Format validation errors for better readability
          if (Array.isArray(validationErrors)) {
            const formattedErrors = validationErrors.map((err: any) => {
              if (err.path && err.path.includes('status')) {
                return `Invalid job status. Please select a valid status.`;
              } else if (err.path && err.path.includes('scheduledAt')) {
                return `Invalid date format for scheduled time.`;
              } else {
                return `${err.path?.join('.') || 'Field'}: ${err.message}`;
              }
            });
            errorMsg = formattedErrors.join('. ');
          } else {
            errorMsg = "Validation error in form data";
          }
        } else if (error?.response?.data?.message) {
          errorMsg = error.response.data.message;
        } else if (error?.response?.data?.error) {
          errorMsg = error.response.data.error;
        } else if (error instanceof Error) {
          errorMsg = error.message;
        }
        
        console.error("Detailed job creation error:", errorMsg);
        toast.error(errorMsg);
      }
    } catch (error: any) {
      console.error("Error in submission process:", error);
      const errorMsg = error?.message || "An unexpected error occurred";
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold text-gray-700">New Job</h1>
        <button 
          onClick={() => history.goBack()} 
          className="text-blue-500 hover:text-blue-600"
        >
          Minimize
        </button>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Client Details Panel */}
          <div className="bg-white rounded-lg border p-4 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 text-gray-700">Client Details</h2>
              {/* Client Name with autocomplete */}
            <div className="mb-4">
              <AutocompleteInput
                name="clientName"
                value={formState.clientName}
                onChange={handleClientNameChange}
                onSelect={(option) => handleClientSelect(Number(option.id))}
                options={clientSuggestions.map(suggestion => ({
                  id: suggestion.id,
                  label: suggestion.displayText,
                  value: suggestion.name
                }))}
                label="Client name"
                placeholder="Start typing a name..."
                required={true}
                isLoading={isSearchingClients}
              />
            </div>
            
            {/* Company name */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company name
              </label>
              <input
                type="text"
                name="companyName"
                value={formState.companyName}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                placeholder="Company name"
              />
            </div>
            
            {/* Phone & Extension */}
            <div className="mb-4 grid grid-cols-4 gap-2">
              <div className="col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formState.phone}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="Phone"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ext
                </label>
                <input
                  type="text"
                  name="phoneExt"
                  value={formState.phoneExt}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="Ext"
                />
              </div>
            </div>
            
            <div className="mb-1">
              <button 
                type="button"
                className="text-blue-500 text-sm hover:text-blue-600"
              >
                Add phone
              </button>
            </div>
            
            {/* Email */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formState.email}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                placeholder="Email"
              />
            </div>
          </div>

          {/* Service Location Panel */}
          <div className="bg-white rounded-lg border p-4 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 text-gray-700">Service Location</h2>
            
            {/* Address & Unit */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              <div className="col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Address
                </label>
                <input
                  type="text"
                  name="address"
                  value={formState.address}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="Address"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Unit
                </label>
                <input
                  type="text"
                  name="unit"
                  value={formState.unit}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="Unit"
                />
              </div>
            </div>
            
            {/* City & Region */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  City
                </label>
                <input
                  type="text"
                  name="city"
                  value={formState.city}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="City"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Region
                </label>
                <input
                  type="text"
                  name="region"
                  value={formState.region}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="Region"
                />
              </div>
            </div>
            
            {/* Postal Code & Country */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Postal Code
                </label>
                <input
                  type="text"
                  name="postalCode"
                  value={formState.postalCode}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="Postal Code"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Country
                </label>
                <select
                  name="country"
                  value={formState.country}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                >
                  <option value="">Select Country</option>
                  <option value="USA">United States</option>
                  <option value="CAN">Canada</option>
                  <option value="MEX">Mexico</option>
                </select>
              </div>
            </div>
          </div>
          
          {/* Job Details Panel */}
          <div className="bg-white rounded-lg border p-4 shadow-sm">
            <h2 className="text-lg font-semibold mb-4 text-gray-700">Job Details</h2>
            
            {/* Job Type */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Job type
              </label>
              <select
                name="jobTypeId"
                value={formState.jobTypeId || ''}
                onChange={handleJobTypeChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
              >
                <option value="">Select Job Type</option>
                {jobTypes.map(type => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Job Source */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Job source <span className="text-red-500">*</span>
              </label>
              <select
                name="jobSource"
                value={formState.jobSource}
                onChange={handleJobSourceChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                required
              >
                <option value="">Select Source</option>
                {jobSources.map((source: string) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </div>
            
            {/* Job Description */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Job description
              </label>
              <textarea
                name="description"
                value={formState.description}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                rows={5}
                placeholder="Describe the job..."
              />
            </div>
          </div>
          
          {/* Scheduled Panel */}
          <div className="bg-white rounded-lg border p-4 shadow-sm">            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-700">Scheduled</h2>
              <ToggleSwitch 
                checked={formState.scheduled} 
                onChange={handleScheduledToggle} 
              />
            </div>
            
            {formState.scheduled && (
              <>                {/* Start Date & Time */}
                <div className="mb-4">
                  <span className="block text-sm font-medium text-gray-700 mb-1">
                    Starts
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <DatePicker
                        name="startDate"
                        value={formState.startDate}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div>
                      <TimePicker
                        label="At"
                        name="startTime"
                        value={formState.startTime}
                        onChange={handleInputChange}
                        disabled={formState.allDayEvent}
                      />
                    </div>
                  </div>
                </div>
                  {/* End Date & Time */}
                <div className="mb-4">
                  <span className="block text-sm font-medium text-gray-700 mb-1">
                    Ends
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <DatePicker
                        name="endDate"
                        value={formState.endDate}
                        onChange={handleInputChange}
                        disabled={formState.allDayEvent}
                      />
                    </div>
                    <div>
                      <TimePicker
                        label="At"
                        name="endTime"
                        value={formState.endTime}
                        onChange={handleInputChange}
                        disabled={formState.allDayEvent}
                      />
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-between items-center mb-4">
                  <button
                    type="button"
                    className="text-blue-500 text-sm hover:text-blue-600"
                  >
                    Set recurring schedule
                  </button>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="allDayEvent"
                      name="allDayEvent"
                      checked={formState.allDayEvent}
                      onChange={handleCheckboxChange}
                      className="mr-2"
                    />
                    <label htmlFor="allDayEvent" className="text-sm text-gray-700">
                      All-day event
                    </label>
                  </div>
                </div>
                
                {/* Assign Team Members */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assign team members
                  </label>              <select
                    name="assignedUserIds"
                    value={formState.assignedUserIds[0] || ''}
                    onChange={handleTechnicianChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  >
                    <option value="">Select Team Members</option>
                    {technicians.map(tech => (
                      <option key={tech.id} value={tech.id}>
                        {tech.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <button
                  type="button"
                  className="text-blue-500 text-sm hover:text-blue-600"
                >
                  Show schedule
                </button>
              </>
            )}
          </div>
        </div>
          {/* Submit and Clear Buttons */}
        <div className="mt-8 flex justify-center space-x-4">
          <button
            type="button"
            className="px-8 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
            onClick={() => {
              // Show confirmation before discarding changes
              if (formModified && !window.confirm('Are you sure you want to clear all form data?')) {
                return;
              }
              // Reset form to initial state
              setFormState({
                clientName: '',
                companyName: '',
                phone: '',
                phoneExt: '',
                email: '',
                address: '',
                unit: '',
                city: '',
                region: '',
                postalCode: '',
                country: '',
                jobTypeId: null,
                jobSource: '',
                description: '',
                scheduled: true,
                startDate: today,
                startTime: '09:00',
                endDate: today,
                endTime: '10:00',
                allDayEvent: false,
                assignedUserIds: [],
              });
              setSelectedClient(null);
              setFormModified(false);
            }}
          >
            Clear Form
          </button>
          <button
            type="submit"
            className="px-8 py-3 bg-yellow-400 hover:bg-yellow-500 text-gray-900 font-medium rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating...' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default NewJobPage;
