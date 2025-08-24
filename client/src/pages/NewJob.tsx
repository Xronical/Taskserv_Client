import React, { useState, useEffect, useRef } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { api } from '../utils/apiConfig';
import { toastService } from '../utils/toast';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import DatePicker from '../components/DatePicker';
import TimePicker from '../components/TimePicker';
import ToggleSwitch from '../components/ToggleSwitch';
import AutocompleteInput from '../components/AutocompleteInput';
import AddressAutocomplete from '../components/AddressAutocomplete';
import ErrorBoundary from '../components/ErrorBoundary';
import FallbackAddressInput from '../components/FallbackAddressInput';
import { GOOGLE_PLACES_API_KEY as PLACES_API_KEY, AddressDetails } from '../utils/googlePlacesConfig';
import { formatPhoneNumber, validateEmail, validatePhoneNumber } from '../utils/formatters';

// Icons for enhanced UX
const CheckIcon = () => (
  <svg className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const AlertIcon = () => (
  <svg className="h-5 w-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 18.5c-.77.833.192 2.5 1.732 2.5z" />
  </svg>
);

const UserIcon = () => (
  <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const LocationIcon = () => (
  <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const BriefcaseIcon = () => (
  <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0H8m8 0v2a2 2 0 01-2 2H10a2 2 0 01-2-2V6m8 0H8" />
  </svg>
);

const CalendarIcon = () => (
  <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const LoadingSpinner = () => (
  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

// Types
interface Client {
  id: number;
  name: string;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  email?: string;
  phone?: string;
  address?: string;
  unit?: string;
  city?: string;
  state?: string; // Maps to region in UI
  zipCode?: string; // Maps to postalCode in UI
  country?: string;
  company?: {
    id: number;
    name: string;
  };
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

// Field validation states
interface ValidationState {
  [key: string]: {
    isValid: boolean;
    message: string;
    touched: boolean;
  };
}

// Step progress for form sections
interface StepProgress {
  client: boolean;
  location: boolean;
  details: boolean;
  schedule: boolean;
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
  const location = useLocation();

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
  
  // Enhanced validation state
  const [validation, setValidation] = useState<ValidationState>({});
  
  // Step progress tracking
  const [stepProgress, setStepProgress] = useState<StepProgress>({
    client: false,
    location: false,
    details: false,
    schedule: false,
  });
  // Enhanced loading states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSearchingClients, setIsSearchingClients] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  
  // Data states
  const [clientSuggestions, setClientSuggestions] = useState<ClientSuggestion[]>([]);
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
  const [jobSources, setJobSources] = useState<string[]>(DEFAULT_JOB_SOURCE_OPTIONS);  const [technicians, setTechnicians] = useState<User[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientDataLoaded, setClientDataLoaded] = useState(false);
  const clientDataLoadedRef = useRef(false);
    
  // UI states
  const [showClientSuggestions, setShowClientSuggestions] = useState(false);const [formModified, setFormModified] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(false);
  const [autoFilledFields, setAutoFilledFields] = useState<string[]>([]);
  
  const clientNameRef = useRef<HTMLDivElement>(null);// Enhanced validation functions with better feedback
  const validateField = (name: string, value: string | number | null): { isValid: boolean; message: string } => {
    switch (name) {
      case 'clientName':
        if (!value || (typeof value === 'string' && value.trim().length === 0)) {
          return { isValid: false, message: 'Client name is required' };
        }
        if (typeof value === 'string' && value.trim().length < 2) {
          return { isValid: false, message: 'Client name must be at least 2 characters' };
        }
        if (typeof value === 'string' && value.trim().length > 100) {
          return { isValid: false, message: 'Client name cannot exceed 100 characters' };
        }
        return { isValid: true, message: '' };
        case 'email':
        if (value && typeof value === 'string' && value.trim().length > 0) {
          const isValid = validateEmail(value) === true;
          return { isValid, message: isValid ? '' : 'Invalid email format' };
        }
        return { isValid: true, message: '' };
      
      case 'phone':
        if (value && typeof value === 'string' && value.trim().length > 0) {
          const isValid = validatePhoneNumber(value) === true;
          return { isValid, message: isValid ? '' : 'Invalid phone format' };
        }
        return { isValid: true, message: '' };
      
      case 'jobSource':
        if (!value || (typeof value === 'string' && value.trim().length === 0)) {
          return { isValid: false, message: 'Job source is required' };
        }
        return { isValid: true, message: '' };
      
      case 'startDate':
        if (formState.scheduled && (!value || (typeof value === 'string' && value.trim().length === 0))) {
          return { isValid: false, message: 'Start date required' };
        }
        if (formState.scheduled && typeof value === 'string' && value.trim().length > 0) {
          const selectedDate = new Date(value);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          if (selectedDate < today) {
            return { isValid: false, message: 'Date cannot be in the past' };
          }
        }
        return { isValid: true, message: '' };
      
      case 'startTime':
        if (formState.scheduled && !formState.allDayEvent && (!value || (typeof value === 'string' && value.trim().length === 0))) {
          return { isValid: false, message: 'Start time required' };
        }
        return { isValid: true, message: '' };
      
      case 'description':
        if (value && typeof value === 'string' && value.length > 1000) {
          return { isValid: false, message: 'Description cannot exceed 1000 characters' };
        }
        return { isValid: true, message: '' };
      
      default:
        return { isValid: true, message: '' };
    }
  };
  const updateValidation = (name: string, value: any, touched: boolean = true) => {
    const validation = validateField(name, value);
    setValidation(prev => ({
      ...prev,
      [name]: {
        ...validation,
        touched
      }
    }));
  };
  // Calculate step progress
  const calculateStepProgress = () => {
    const client = !!(formState.clientName && validation.clientName?.isValid !== false);
    const location = !!(formState.address || formState.city);
    const details = !!(formState.jobSource && validation.jobSource?.isValid !== false);
    const schedule = !formState.scheduled || !!(formState.startDate && (formState.allDayEvent || formState.startTime));
    
    setStepProgress({ client, location, details, schedule });
  };

  // Auto-save draft functionality
  const saveDraft = () => {
    if (autoSaveEnabled && formModified) {
      try {
        localStorage.setItem('jobFormDraft', JSON.stringify({
          formState,
          timestamp: new Date().toISOString()
        }));
      } catch (error) {
        console.error('Failed to save draft:', error);
      }
    }
  };

  const loadDraft = () => {
    try {
      const draft = localStorage.getItem('jobFormDraft');
      if (draft) {
        const { formState: draftState, timestamp } = JSON.parse(draft);
        const draftAge = Date.now() - new Date(timestamp).getTime();
        
        // Load draft if it's less than 24 hours old
        if (draftAge < 24 * 60 * 60 * 1000) {
          const shouldLoad = window.confirm('A draft of this form was found. Would you like to restore it?');
          if (shouldLoad) {
            setFormState(draftState);
            setFormModified(true);
            toastService.success('Draft restored successfully');
          } else {
            localStorage.removeItem('jobFormDraft');
          }
        } else {
          localStorage.removeItem('jobFormDraft');
        }
      }
    } catch (error) {
      console.error('Failed to load draft:', error);
      localStorage.removeItem('jobFormDraft');
    }
  };

  const clearDraft = () => {
    localStorage.removeItem('jobFormDraft');
  };  // Enhanced form initialization
  useEffect(() => {
    // Draft loading is disabled
    // loadDraft();
    const fetchData = async () => {
      setIsLoadingData(true);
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
        toastService.error("Failed to load form data");
        
        // Set fallback job types
        const fallbackJobTypes = [
          { id: 1, name: 'Repair' },
          { id: 2, name: 'Installation' },
          { id: 3, name: 'Maintenance' },
          { id: 4, name: 'Consultation' },
        ];
        setJobTypes(fallbackJobTypes);
      } finally {
        setIsLoadingData(false);
      }
    };
      fetchData();
  }, []);  // Handle URL parameters for prefilling client data
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const clientId = searchParams.get('clientId');
    
    // Only load client data if we have a clientId and haven't loaded it yet
    if (clientId && !clientDataLoaded && !clientDataLoadedRef.current) {
      clientDataLoadedRef.current = true; // Set ref immediately to prevent race conditions
      
      const fetchClientData = async () => {
        try {
          console.log('Fetching client data for ID:', clientId);
          const response = await api.get(`/clients/${clientId}`);
          
          if (response.data && response.data.data) {
            const client = response.data.data;
            console.log('Client data received:', client);
            
            // Update form state with client information
            setFormState(prev => ({
              ...prev,
              clientName: client.name || `${client.firstName || ''} ${client.lastName || ''}`.trim(),
              companyName: client.companyName || '',
              phone: client.phone || '',
              email: client.email || '',
              address: client.address || '',
              unit: client.unit || '',
              city: client.city || '',
              region: client.state || client.region || '',
              postalCode: client.zipCode || client.postalCode || '',
              country: client.country || ''
            }));
            
            // Set the selected client
            setSelectedClient(client);
            
            // Mark fields as auto-filled for visual feedback
            const fieldsToMark = ['clientName', 'companyName', 'phone', 'email', 'address', 'city', 'region', 'postalCode', 'country'];
            setAutoFilledFields(fieldsToMark.filter(field => {
              switch (field) {
                case 'clientName': return client.name || client.firstName || client.lastName;
                case 'companyName': return client.companyName;
                case 'phone': return client.phone;
                case 'email': return client.email;
                case 'address': return client.address;
                case 'city': return client.city;
                case 'region': return client.state || client.region;
                case 'postalCode': return client.zipCode || client.postalCode;
                case 'country': return client.country;
                default: return false;
              }
            }));
              // Mark as loaded to prevent duplicate loading
            setClientDataLoaded(true);
            
            toastService.success(`Client information loaded: ${client.name || 'Client'}`, {
              toastId: `client-loaded-${clientId}`
            });
          }
        } catch (error) {
          console.error('Error fetching client data:', error);
          toastService.error('Failed to load client information');
          clientDataLoadedRef.current = false; // Reset on error
        }
      };
      
      fetchClientData();
    }
  }, [location.search]);

  // Enhanced form tracking and validation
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
      // Calculate step progress
    calculateStepProgress();
    
    // Auto-save draft functionality is disabled
    // const autoSaveTimer = setTimeout(saveDraft, 2000);
    // return () => clearTimeout(autoSaveTimer);
  }, [formState]);

  // Validation updates
  useEffect(() => {
    Object.keys(formState).forEach(key => {
      const value = formState[key as keyof JobFormState];
      if (validation[key]?.touched) {
        updateValidation(key, value, true);
      }
    });
  }, [formState.scheduled, formState.allDayEvent]);
  // Add confirmation when navigating away with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (formModified) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };

    // Add keyboard shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+S or Cmd+S to submit form
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (!isSubmitting) {
          document.querySelector('form')?.requestSubmit();
        }
      }
      
      // Escape to clear form (with confirmation)
      if (e.key === 'Escape' && formModified) {
        if (window.confirm('Clear form data? (Press Escape again to confirm)')) {
          // Reset form logic here would go
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('keydown', handleKeyDown);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [formModified, isSubmitting]);// Close suggestions when clicking outside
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
  }, []);  // Enhanced input changes with real-time validation and smart suggestions
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Apply character limits with feedback
    let finalValue = value;
    if (name === 'description' && value.length > 1000) {
      finalValue = value.substring(0, 1000);
      toastService.warning('Description has been trimmed to 1000 characters');
    }
    if (name === 'clientName' && value.length > 100) {
      finalValue = value.substring(0, 100);
      toastService.warning('Client name has been trimmed to 100 characters');
    }
    
    // Special handling for phone number formatting
    if (name === 'phone') {
      const formattedPhone = formatPhoneNumber(finalValue);
      setFormState(prev => ({ ...prev, [name]: formattedPhone }));
      updateValidation(name, formattedPhone);
    } else {
      setFormState(prev => ({ ...prev, [name]: finalValue }));
      updateValidation(name, finalValue);
    }
  };  // Enhanced client name change with validation and immediate search
  const handleClientNameChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Update form state
    setFormState(prev => ({ ...prev, clientName: value }));
    updateValidation('clientName', value);
    
    // Clear selected client when search term changes ONLY if it doesn't match the selected client's name
    if (selectedClient && selectedClient.name !== value) {
      console.log("Clearing selected client because name changed from", selectedClient.name, "to", value);
      setSelectedClient(null);
      setAutoFilledFields([]);  // Clear autofilled indicators when client is deselected
    }
    
    // Always display dropdown when typing
    setShowClientSuggestions(true);
    setShowClientSuggestions(true);
    
    // For empty search, show empty results but keep dropdown open
    if (value.length === 0) {
      setClientSuggestions([]);
      return;
    }
    
    setIsSearchingClients(true);
    
    try {
      console.log("Searching for clients with query:", value);
      
      // First try: Get all clients and filter locally if it's a short list
      const response = await api.get('/clients', {
        params: {
          limit: 100, // Get a reasonable number of clients
          sort: 'name'
        }
      });
      
      if (response.data && Array.isArray(response.data.data)) {
        const allClients = response.data.data;
        console.log(`Found ${allClients.length} clients total`);
        
        // Filter clients client-side for more responsive UI
        const searchTermLower = value.toLowerCase();
        const filteredClients = allClients.filter(
          (client: Client) => 
            client.name?.toLowerCase().includes(searchTermLower) || 
            client.company?.name?.toLowerCase().includes(searchTermLower) ||
            client.email?.toLowerCase().includes(searchTermLower) ||
            client.phone?.includes(value)
        );
        
        // Format suggestions with more information for better identification
        const suggestions = filteredClients.map((client: Client) => ({
          id: client.id,
          name: client.name,
          displayText: client.company?.name
            ? `${client.name} (${client.company.name})`
            : client.address 
              ? `${client.name} (${client.address}${client.city ? `, ${client.city}` : ''})`
              : client.name
        }));
        
        console.log(`Showing ${suggestions.length} matching clients`);
        setClientSuggestions(suggestions);
      }
    } catch (error) {
      console.error("Error searching clients:", error);
      setClientSuggestions([]);
    } finally {
      setIsSearchingClients(false);
    }
  };
  
  // Handle client creation from the autocomplete
  const handleCreateNewClient = (clientName: string) => {
    // Set the client name in the form
    setFormState(prev => ({ ...prev, clientName }));
    setShowClientSuggestions(false);
    
    // Show a helpful message
    toastService.info("Enter client details and submit to create a new client");
    
    // Focus the next field (company name)
    const companyInput = document.querySelector('input[name="companyName"]') as HTMLInputElement;
    if (companyInput) {
      companyInput.focus();
    }
  };
    // Handle client selection from suggestions
  const handleClientSelect = async (option: any) => {
    try {
      console.log("Client selected:", option);
      console.log("Option structure:", JSON.stringify(option, null, 2));
      
      const clientId = Number(option.id);
      
      if (isNaN(clientId)) {
        console.error("Invalid client ID:", option.id);
        toastService.error("Failed to select client: Invalid ID");
        return;
      }
      
      console.log("Fetching client details for ID:", clientId);
      const response = await api.get(`/clients/${clientId}`);
      console.log("API response:", response);
      console.log("Response data:", response.data);
      
      // Check if the response has the expected structure
      let client;
      if (response.data && response.data.data) {
        // API returns {status: 'success', data: clientObject}
        client = response.data.data;
      } else if (response.data) {
        // API returns clientObject directly
        client = response.data;
      } else {
        console.error("Unexpected response structure:", response);
        toastService.error("Failed to load client details: Invalid response");
        return;
      }
      
      console.log("Parsed client data:", client);
      
      if (client && client.id) {
        console.log("Setting selectedClient to:", client);
        setSelectedClient(client);
        
        // Enhanced autofill: populate all available client fields for job convenience
        // User can still modify any field before creating the job
        setFormState(prev => {
          console.log("Current form state before update:", prev);
          const fieldsToAutofill = [];
          const updatedFormState = { ...prev };
          
          // Contact Information
          updatedFormState.clientName = client.name || '';
          console.log("Setting clientName to:", client.name);
          
          if (client.company?.name || client.companyName) {
            updatedFormState.companyName = client.company?.name || client.companyName || '';
            fieldsToAutofill.push('companyName');
            console.log("Setting companyName to:", updatedFormState.companyName);
          }
          
          if (client.phone) {
            updatedFormState.phone = client.phone;
            fieldsToAutofill.push('phone');
            console.log("Setting phone to:", client.phone);
          }
          
          if (client.email) {
            updatedFormState.email = client.email;
            fieldsToAutofill.push('email');
            console.log("Setting email to:", client.email);
          }
          
          // Service Location - Auto-fill with client address as starting point
          // User can modify if job location differs from client address
          if (client.address) {
            updatedFormState.address = client.address;
            fieldsToAutofill.push('address');
            console.log("Setting address to:", client.address);
          }
          
          if (client.unit) {
            updatedFormState.unit = client.unit;
            fieldsToAutofill.push('unit');
          }
          
          if (client.city) {
            updatedFormState.city = client.city;
            fieldsToAutofill.push('city');
            console.log("Setting city to:", client.city);
          }
          
          if (client.state) {
            updatedFormState.region = client.state;
            fieldsToAutofill.push('region');
            console.log("Setting region to:", client.state);
          }
          
          if (client.zipCode) {
            updatedFormState.postalCode = client.zipCode;
            fieldsToAutofill.push('postalCode');
            console.log("Setting postalCode to:", client.zipCode);
          }
          
          if (client.country) {
            updatedFormState.country = client.country;
            fieldsToAutofill.push('country');
          }
          
          // Extract phone extension if available
          if (client.phone) {
            const extMatch = client.phone.match(/ext\.?\s*(\d+)/i);
            if (extMatch) {
              updatedFormState.phoneExt = extMatch[1];
              fieldsToAutofill.push('phoneExt');
            }
          }
          
          // Update auto-filled fields tracking
          setAutoFilledFields(fieldsToAutofill);
          console.log("Fields to autofill:", fieldsToAutofill);
          console.log("Updated form state:", updatedFormState);
          
          return updatedFormState;
        });
        
        setShowClientSuggestions(false);
        
        // Enhanced success message with autofill information
        const autofilledFields = [];
        if (client.phone) autofilledFields.push('phone');
        if (client.email) autofilledFields.push('email');
        if (client.address) autofilledFields.push('address');
        if (client.company?.name || client.companyName) autofilledFields.push('company');
          const message = autofilledFields.length > 0 
          ? `Selected client: ${client.name}. Auto-filled: ${autofilledFields.join(', ')}. You can modify any field before creating the job.`
          : `Selected client: ${client.name}`;
          
        toastService.success(message);
      } else {
        console.error("Invalid client data received:", client);
        toastService.error("Failed to load client details: Invalid client data");
      }
    } catch (error) {
      console.error("Error fetching client details:", error);
      toastService.error("Failed to load client details");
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
    // Handle address selection from Google Places autocomplete
  const handleAddressSelect = (addressDetails: AddressDetails) => {
    // Map full country names to country codes for the select dropdown
    const countryMapping: Record<string, string> = {
      "United States": "USA",
      "United States of America": "USA",
      "USA": "USA",
      "Canada": "CAN",
      "Mexico": "MEX"
    };
    
    // Get the country code or use empty string if not found
    const countryCode = countryMapping[addressDetails.country] || "";
    
    // Log for debugging
    console.log("Country from API:", addressDetails.country);
    console.log("Mapped country code:", countryCode);
    
    setFormState(prev => ({
      ...prev,
      address: addressDetails.streetAddress,
      city: addressDetails.city,
      region: addressDetails.state,
      postalCode: addressDetails.postalCode,
      country: countryCode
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
      toastService.error("Client name is required");
      return;
    }

    // Validate job source
    if (!formState.jobSource.trim()) {
      toastService.error("Job source is required");
      return;
    }

    // Validate email if provided
    if (formState.email && !validateEmail(formState.email)) {
      toastService.error("Please enter a valid email address");
      return;
    }

    // Validate phone if provided
    if (formState.phone && !validatePhoneNumber(formState.phone)) {
      toastService.error("Please enter a valid phone number");
      return;
    }

    // For scheduled jobs, validate date and time
    if (formState.scheduled) {
      if (!formState.startDate) {
        toastService.error("Start date is required for scheduled jobs");
        return;
      }
      
      if (!formState.allDayEvent && !formState.startTime) {
        toastService.error("Start time is required for scheduled jobs");
        return;
      }
    }
    
    setIsSubmitting(true);
    
    try {
      // Debug logging for client selection
      console.log("Selected client before submission:", selectedClient);
      console.log("Selected client ID:", selectedClient?.id);
      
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
          const clientResponse = await api.post('/clients', validatedPayload, {
            headers: {
              'X-Suppress-Toast': 'true'
            }
          });
            // Log the response for debugging
          console.log('Client creation response:', clientResponse);
          
          // Check for successful response in the expected format
          if (clientResponse.data && clientResponse.data.status === 'success' && clientResponse.data.data && clientResponse.data.data.id) {
            // Extract client ID from the nested data property
            clientId = clientResponse.data.data.id;
            // Client creation success will be included in the overall job creation message
          } else if (clientResponse.data && clientResponse.data.id) {
            // Handle alternative response format
            clientId = clientResponse.data.id;
            // Client creation success will be included in the overall job creation message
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
          toastService.error("Invalid date format. Please check your date and time inputs.");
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
          const jobResponse = await api.post('/jobs', jobPayload, {
          headers: {
            'X-Suppress-Toast': 'true'
          }
        });
        // Log the job response for debugging
        console.log('Job creation response:', jobResponse);
          if (jobResponse.data && (jobResponse.data.id || (jobResponse.data.data && jobResponse.data.data.id))) {
          // Show one consolidated success message for the whole operation
          const message = !selectedClient ? 
            "Job and new client created successfully" : 
            "Job created successfully";
          toastService.success(message);
          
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
        toastService.error(errorMsg);
      }    } catch (error: any) {
      console.error("Error in submission process:", error);
      const errorMsg = error?.message || "An unexpected error occurred";
      toastService.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };
    // Handle client dropdown toggle (for showing all clients)
  const handleClientDropdownToggle = () => {
    if (!showClientSuggestions) {
      // If dropdown is being opened and we have no suggestions yet, fetch all clients
      if (clientSuggestions.length === 0 && !isSearchingClients) {
        setIsSearchingClients(true);
        
        api.get('/clients', {
          params: {
            limit: 100,
            sort: 'name'
          }
        })
        .then(response => {
          if (response.data && Array.isArray(response.data.data)) {
            const clients = response.data.data;
            const suggestions = clients.map((client: Client) => ({
              id: client.id,
              name: client.name,
              displayText: client.company?.name
                ? `${client.name} (${client.company.name})`
                : client.address 
                  ? `${client.name} (${client.address}${client.city ? `, ${client.city}` : ''})`
                  : client.name
            }));
            setClientSuggestions(suggestions);
          }
        })
        .catch(error => {
          console.error("Error fetching all clients:", error);
        })
        .finally(() => {
          setIsSearchingClients(false);
        });
      }
    }
    
    setShowClientSuggestions(!showClientSuggestions);
  };
  
  return (
    <div className="min-h-screen bg-gray-50 p-4">      {/* Progress Bar */}
      <div className="max-w-6xl mx-auto mb-6">
        <div className="bg-white rounded-lg shadow-sm p-4">          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-800">New Job</h1>
              <div className="ml-3 px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                {Object.values(stepProgress).filter(Boolean).length}/4
              </div>
            </div>            <div className="flex items-center space-x-3">
              {/* Auto-save indicator removed since auto-save is disabled */}
              <button 
                onClick={() => {
                  if (formModified && !window.confirm('Discard changes?')) {
                    return;
                  }
                  clearDraft();
                  history.goBack();
                }} 
                className="text-gray-500 hover:text-gray-700 p-1 rounded"
                title="Close"
              >
                ✕
              </button>
            </div>
          </div>
            {/* Progress Steps */}
          <div className="relative">
            <div className="flex items-center space-x-3">
              <div className={`flex items-center ${stepProgress.client ? 'text-green-600' : 'text-gray-400'}`}>
                <div className={`p-1 rounded-full ${stepProgress.client ? 'bg-green-100' : 'bg-gray-100'}`}>
                  {stepProgress.client ? <CheckIcon /> : <UserIcon />}
                </div>
                <span className="ml-1 text-sm">Client</span>
              </div>
              <div className={`h-1 flex-1 rounded-full ${stepProgress.client ? 'bg-green-300' : 'bg-gray-300'}`}></div>
              
              <div className={`flex items-center ${stepProgress.location ? 'text-green-600' : 'text-gray-400'}`}>
                <div className={`p-1 rounded-full ${stepProgress.location ? 'bg-green-100' : 'bg-gray-100'}`}>
                  {stepProgress.location ? <CheckIcon /> : <LocationIcon />}
                </div>
                <span className="ml-1 text-sm">Location</span>
              </div>
              <div className={`h-1 flex-1 rounded-full ${stepProgress.location ? 'bg-green-300' : 'bg-gray-300'}`}></div>
              
              <div className={`flex items-center ${stepProgress.details ? 'text-green-600' : 'text-gray-400'}`}>
                <div className={`p-1 rounded-full ${stepProgress.details ? 'bg-green-100' : 'bg-gray-100'}`}>
                  {stepProgress.details ? <CheckIcon /> : <BriefcaseIcon />}
                </div>
                <span className="ml-1 text-sm">Details</span>
              </div>
              <div className={`h-1 flex-1 rounded-full ${stepProgress.details ? 'bg-green-300' : 'bg-gray-300'}`}></div>
              
              <div className={`flex items-center ${stepProgress.schedule ? 'text-green-600' : 'text-gray-400'}`}>
                <div className={`p-1 rounded-full ${stepProgress.schedule ? 'bg-green-100' : 'bg-gray-100'}`}>
                  {stepProgress.schedule ? <CheckIcon /> : <CalendarIcon />}
                </div>
                <span className="ml-1 text-sm">Schedule</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoadingData && (
        <div className="max-w-6xl mx-auto">
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <LoadingSpinner />
            <p className="text-gray-600 mt-2">Loading form data...</p>
          </div>        </div>
      )}

      {/* Main Form */}
      {!isLoadingData && (
        <form onSubmit={handleSubmit} className="max-w-6xl mx-auto space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Client Details Panel */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className={`p-3 border-b border-gray-200 ${stepProgress.client ? 'bg-green-50' : 'bg-gray-50'}`}>
                <div className="flex items-center">
                  {stepProgress.client ? <CheckIcon /> : <UserIcon />}
                  <h2 className="ml-2 text-lg font-semibold text-gray-700">Client</h2>                  <span className="ml-2 text-sm text-red-500">*</span>
                </div>
              </div>
              <div className="p-4 space-y-4">
                {/* Client Name */}
                <div>
                  <AutocompleteInput
                    name="clientName"
                    value={formState.clientName}
                    onChange={handleClientNameChange}
                    onSelect={handleClientSelect}
                    onCreateNew={handleCreateNewClient}
                    options={clientSuggestions.map(suggestion => ({
                      id: suggestion.id,
                      label: suggestion.displayText,
                      value: suggestion.name
                    }))}
                    label="Client name"
                    placeholder="Start typing to search clients..."
                    required={true}
                    isLoading={isSearchingClients}
                    debounceMs={300}
                    allowCreation={true}
                    showAllOnFocus={false}
                    showDropdownOnlyWhenTyping={true}                    onToggleDropdown={handleClientDropdownToggle} // Handle dropdown toggle
                  />
                  {validation.clientName?.touched && !validation.clientName?.isValid && (
                    <div className="mt-1 flex items-center text-red-600 text-sm">
                      <AlertIcon />
                      <span className="ml-1">{validation.clientName.message}</span>
                    </div>
                  )}
                  {selectedClient && (
                    <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-md">
                      <div className="flex items-center text-green-700 text-sm">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <span>✓ Client selected: {selectedClient.name} (ID: {selectedClient.id})</span>
                      </div>                </div>
                  )}
                </div>
                
                {/* Company name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Company                  {autoFilledFields.includes('companyName') && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                        <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Auto-filled
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    name="companyName"
                    value={formState.companyName}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      autoFilledFields.includes('companyName') 
                        ? 'border-green-300 bg-green-50' 
                        : 'border-gray-300'
                    }`}
                    placeholder="Company name"
                  />
                </div>
                  {/* Phone & Extension */}
                <div className="grid grid-cols-4 gap-2">
                  <div className="col-span-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone
                      {autoFilledFields.includes('phone') && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          Auto-filled
                        </span>
                      )}
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formState.phone}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 ${
                        validation.phone?.touched && !validation.phone?.isValid 
                          ? 'border-red-300 focus:ring-red-500' 
                          : autoFilledFields.includes('phone')
                            ? 'border-green-300 bg-green-50 focus:ring-blue-500 focus:border-transparent'
                            : 'border-gray-300 focus:ring-blue-500 focus:border-transparent'
                      }`}
                      placeholder="(555) 123-4567"
                    />
                    {validation.phone?.touched && !validation.phone?.isValid && (
                      <div className="mt-1 text-red-600 text-xs">{validation.phone.message}</div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Ext
                      {autoFilledFields.includes('phoneExt') && (
                        <span className="ml-1 inline-flex items-center px-1 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          Auto
                        </span>
                      )}
                    </label>
                    <input
                      type="text"
                      name="phoneExt"
                      value={formState.phoneExt}
                      onChange={handleInputChange}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                        autoFilledFields.includes('phoneExt') 
                          ? 'border-green-300 bg-green-50' 
                          : 'border-gray-300'
                      }`}
                      placeholder="123"
                    />
                  </div>
                </div>
                  {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                    {autoFilledFields.includes('email') && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                        <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Auto-filled
                      </span>
                    )}
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formState.email}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 ${
                      validation.email?.touched && !validation.email?.isValid 
                        ? 'border-red-300 focus:ring-red-500' 
                        : autoFilledFields.includes('email')
                          ? 'border-green-300 bg-green-50 focus:ring-blue-500 focus:border-transparent'
                          : 'border-gray-300 focus:ring-blue-500 focus:border-transparent'
                    }`}
                    placeholder="email@example.com"
                  />
                  {validation.email?.touched && !validation.email?.isValid && (
                    <div className="mt-1 text-red-600 text-xs">{validation.email.message}</div>
                  )}
                </div>
              </div>
            </div>            {/* Service Location Panel */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className={`p-3 border-b border-gray-200 ${stepProgress.location ? 'bg-green-50' : 'bg-gray-50'}`}>
                <div className="flex items-center">
                  {stepProgress.location ? <CheckIcon /> : <LocationIcon />}
                  <h2 className="ml-2 text-lg font-semibold text-gray-700">Location</h2>
                </div>
              </div>
              <div className="p-4 space-y-4">
                {/* Address & Unit */}
                <div className="grid grid-cols-4 gap-2">
                  <div className="col-span-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address
                    </label>
                    <ErrorBoundary>
                      <AddressAutocomplete
                        name="address"
                        value={formState.address}
                        onChange={handleInputChange}
                        onAddressSelect={handleAddressSelect}
                        apiKey={PLACES_API_KEY}
                        placeholder="Start typing address..."
                        className="w-full"
                      />
                    </ErrorBoundary>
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="#"
                    />
                  </div>
                </div>
                
                {/* City & Region */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={formState.city}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      State
                    </label>
                    <input
                      type="text"
                      name="region"
                      value={formState.region}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="State"
                    />
                  </div>
                </div>
                
                {/* Postal Code & Country */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      ZIP
                    </label>
                    <input
                      type="text"
                      name="postalCode"
                      value={formState.postalCode}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="12345"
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select</option>
                      <option value="USA">USA</option>
                      <option value="CAN">Canada</option>
                      <option value="MEX">Mexico</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
              {/* Job Details Panel */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className={`p-3 border-b border-gray-200 ${stepProgress.details ? 'bg-green-50' : 'bg-gray-50'}`}>
                <div className="flex items-center">
                  {stepProgress.details ? <CheckIcon /> : <BriefcaseIcon />}
                  <h2 className="ml-2 text-lg font-semibold text-gray-700">Details</h2>
                  <span className="ml-2 text-sm text-red-500">*</span>
                </div>
              </div>
              <div className="p-4 space-y-4">
                {/* Job Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Job type
                  </label>
                  <select
                    name="jobTypeId"
                    value={formState.jobTypeId || ''}
                    onChange={handleJobTypeChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select type</option>
                    {jobTypes.map(type => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                {/* Job Source */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Job source <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="jobSource"
                    value={formState.jobSource}
                    onChange={handleJobSourceChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 ${
                      validation.jobSource?.touched && !validation.jobSource?.isValid 
                        ? 'border-red-300 focus:ring-red-500' 
                        : 'border-gray-300 focus:ring-blue-500 focus:border-transparent'
                    }`}
                    required
                  >
                    <option value="">Select source</option>
                    {jobSources.map((source: string) => (
                      <option key={source} value={source}>
                        {source}
                      </option>
                    ))}
                  </select>
                  {validation.jobSource?.touched && !validation.jobSource?.isValid && (
                    <div className="mt-1 text-red-600 text-xs">{validation.jobSource.message}</div>
                  )}
                </div>
                
                {/* Job Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={formState.description}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 ${
                      validation.description?.touched && !validation.description?.isValid 
                        ? 'border-red-300 focus:ring-red-500' 
                        : 'border-gray-300 focus:ring-blue-500 focus:border-transparent'
                    }`}
                    rows={3}
                    placeholder="Describe the work needed..."
                    maxLength={1000}
                  />
                  <div className="mt-1 flex justify-between">
                    <div className={`text-xs ${formState.description.length > 900 ? 'text-red-500' : 'text-gray-500'}`}>
                      {formState.description.length}/1000
                    </div>
                  </div>
                  {validation.description?.touched && !validation.description?.isValid && (
                    <div className="mt-1 text-red-600 text-xs">{validation.description.message}</div>
                  )}
                </div>
              </div>
            </div>
              {/* Schedule Panel */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className={`p-3 border-b border-gray-200 ${stepProgress.schedule ? 'bg-green-50' : 'bg-gray-50'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    {stepProgress.schedule ? <CheckIcon /> : <CalendarIcon />}
                    <h2 className="ml-2 text-lg font-semibold text-gray-700">Schedule</h2>
                  </div>
                  <ToggleSwitch 
                    checked={formState.scheduled} 
                    onChange={handleScheduledToggle} 
                  />
                </div>
              </div>
              <div className="p-4">
                {formState.scheduled ? (
                  <div className="space-y-4">                    {/* Start Date & Time in same row */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Start <span className="text-red-500">*</span>
                      </label>
                      <div className="flex gap-2">
                        <div className="flex-[2]">
                          <DatePicker
                            name="startDate"
                            value={formState.startDate}
                            onChange={handleInputChange}
                          />
                          {validation.startDate?.touched && !validation.startDate?.isValid && (
                            <div className="mt-1 text-red-600 text-xs">{validation.startDate.message}</div>
                          )}
                        </div>
                        <div className="flex-[1]">
                          <TimePicker
                            name="startTime"
                            value={formState.startTime}
                            onChange={handleInputChange}
                            disabled={formState.allDayEvent}
                          />
                          {validation.startTime?.touched && !validation.startTime?.isValid && (
                            <div className="mt-1 text-red-600 text-xs">{validation.startTime.message}</div>
                          )}
                        </div>
                      </div>
                    </div>
                        {/* End Date & Time in same row */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        End
                      </label>
                      <div className="flex gap-2">
                        <div className="flex-[2]">
                          <DatePicker
                            name="endDate"
                            value={formState.endDate}
                            onChange={handleInputChange}
                            disabled={formState.allDayEvent}
                          />
                        </div>
                        <div className="flex-[1]">
                          <TimePicker
                            name="endTime"
                            value={formState.endTime}
                            onChange={handleInputChange}
                            disabled={formState.allDayEvent}
                          />
                        </div>
                      </div>
                    </div>
                    
                    {/* All Day Toggle */}
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="allDayEvent"
                        name="allDayEvent"
                        checked={formState.allDayEvent}
                        onChange={handleCheckboxChange}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label htmlFor="allDayEvent" className="ml-2 text-sm text-gray-700">
                        All day
                      </label>
                    </div>
                    
                    {/* Assign Team Member */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Team member
                      </label>
                      <select
                        name="assignedUserIds"
                        value={formState.assignedUserIds[0] || ''}
                        onChange={handleTechnicianChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Select member</option>
                        {technicians.map(tech => (
                          <option key={tech.id} value={tech.id}>
                            {tech.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <div className="mb-3">
                      <CalendarIcon />
                    </div>
                    <h3 className="text-lg font-medium text-gray-700 mb-2">Unscheduled Job</h3>
                    <p className="text-sm mb-4">Job will be added to backlog</p>
                    
                    {/* Team member assignment for unscheduled jobs */}
                    <div className="mt-4 text-left">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Team member
                      </label>
                      <select
                        name="assignedUserIds"
                        value={formState.assignedUserIds[0] || ''}
                        onChange={handleTechnicianChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Select member</option>
                        {technicians.map(tech => (
                          <option key={tech.id} value={tech.id}>
                            {tech.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
            {/* Submit Section */}
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex justify-between items-center">
              <button
                type="button"
                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg"
                onClick={() => {
                  if (formModified && !window.confirm('Clear all form data?')) {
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
                  });                  setSelectedClient(null);
                  setValidation({});
                  setFormModified(false);
                  clearDraft();
                  toastService.success('Form cleared');
                }}
              >
                Clear
              </button>
              
              <button
                type="submit"
                className={`px-6 py-2 text-white font-medium rounded-lg focus:ring-2 focus:ring-offset-2 disabled:opacity-50 flex items-center ${
                  Object.values(stepProgress).filter(Boolean).length === 4
                    ? 'bg-green-600 hover:bg-green-700 focus:ring-green-500'
                    : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
                }`}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <LoadingSpinner />
                    Creating...
                  </>
                ) : (
                  'Create Job'
                )}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default NewJobPage;
