import React, { useState, useEffect, useRef } from 'react';
import { api } from '../utils/apiConfig';
import { Table } from '../components/Table';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { APIError } from '../utils/apiTypes';
import { toast } from 'react-toastify';
import ClientForm from '../components/ClientForm';
import { useHistory } from 'react-router-dom';
import { PencilIcon, PlusIcon, XIcon } from '@heroicons/react/solid';
import { GOOGLE_PLACES_API_KEY as PLACES_API_KEY, AddressDetails } from '../utils/googlePlacesConfig';

// Interface for Client data structure based on Prisma schema
interface Client {
  id: number;
  clientNumber: number; // Company-specific client number
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  zipCode?: string;
  companyId: number;
  isDeleted?: boolean;
  createdAt: string;
  updatedAt: string;
  company?: {
    id: number;
    name: string;
  };
  jobs?: any[]; // For checking if client has no jobs
}

// Interface for the form data when creating a new client
interface NewClientForm {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zipCode: string;
}

// Pagination settings
type PaginationOption = 10 | 25 | 50;
const paginationOptions: PaginationOption[] = [10, 25, 50];

// Available columns for the column selector
interface ColumnOption {
  id: string;
  header: string;
  selected: boolean;
}

// Helper function to get column preferences from localStorage
const getClientColumnPreferences = () => {
  const savedColumns = localStorage.getItem('clientColumnPreferences');
  if (savedColumns) {
    try {
      return JSON.parse(savedColumns);
    } catch (error) {
      console.error('Error parsing saved column preferences:', error);
      return null;
    }
  }
  return null;
};

// Format date to readable format (Thu May 15, 2025 10:01 am)
const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
};

const ClientsPage: React.FC = () => {
  const history = useHistory();

  // State management
  const [clients, setClients] = useState<Client[]>([]);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<PaginationOption>(10);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isColumnFilterOpen, setIsColumnFilterOpen] = useState(false);
  const [showSaveFeedback, setShowSaveFeedback] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    companyName: '',
    phone: '',
    phoneExt: '',
    secondaryPhone: '',
    secondaryPhoneExt: '',
    email: '',
    adSource: '',
    allowBilling: false,
    address: '',
    unit: '',
    city: '',
    region: '',
    postalCode: '',
    country: '',
    mapLocation: '',
  });
  
  // Column filter dropdown ref for click outside
  const columnFilterRef = useRef<HTMLDivElement>(null);

  // Define all available columns
  const allColumns: ColumnOption[] = [
    { id: 'id', header: 'ID', selected: true },
    { id: 'name', header: 'Name', selected: true },
    { id: 'email', header: 'Email', selected: true },
    { id: 'company', header: 'Company', selected: true },
    { id: 'address', header: 'Address', selected: true },
    { id: 'phone', header: 'Phone', selected: true },
    { id: 'createdAt', header: 'Created At', selected: true },
    { id: 'actions', header: 'Actions', selected: true },
  ];
  
  const [visibleColumns, setVisibleColumns] = useState<ColumnOption[]>(allColumns);

  // Load saved column preferences from localStorage
  useEffect(() => {
    const savedColumns = localStorage.getItem('clientColumnPreferences');
    if (savedColumns) {
      try {
        const parsedColumns = JSON.parse(savedColumns);
        // Ensure we have all columns (in case we've added new ones since the preferences were saved)
        const updatedColumns = allColumns.map(col => {
          const savedColumn = parsedColumns.find((saved: any) => saved.id === col.id);
          return savedColumn ? { ...col, selected: savedColumn.selected } : col;
        });
        setVisibleColumns(updatedColumns);
      } catch (error) {
        console.error('Error parsing saved column preferences:', error);
        // If there's an error, fallback to default columns
        setVisibleColumns(allColumns);
      }
    }
  }, []);

  // Close the column filter dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (columnFilterRef.current && !columnFilterRef.current.contains(event.target as Node)) {
        setIsColumnFilterOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Fetch clients on component mount
  useEffect(() => {
    fetchClients();
  }, []);

  // Apply search filter when clients or searchTerm changes
  useEffect(() => {
    if (Array.isArray(clients)) {
      applyFilters();
    }
  }, [clients, searchTerm]);

  // Check for "new" query parameter on mount to open the Add Client modal
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    if (queryParams.get('new') === 'true') {
      setIsAddModalOpen(true);
      // Remove the query parameter
      history.replace('/clients');
    }
  }, [history]);

  // Function to show a brief save feedback message
  const showTemporarySaveFeedback = () => {
    setShowSaveFeedback(true);
    setTimeout(() => {
      setShowSaveFeedback(false);
    }, 2000); // Hide after 2 seconds
  };

  // Toggle column visibility
  const toggleColumnVisibility = (columnId: string) => {
    setVisibleColumns(prevColumns => {
      const newColumns = prevColumns.map(col => 
        col.id === columnId ? { ...col, selected: !col.selected } : col
      );
      // Save to localStorage
      localStorage.setItem('clientColumnPreferences', JSON.stringify(newColumns));
      // Show save feedback
      showTemporarySaveFeedback();
      return newColumns;
    });
  };

  // Reset all columns to visible
  const resetColumnVisibility = () => {
    const resetColumns = allColumns.map(col => ({ ...col, selected: true }));
    setVisibleColumns(resetColumns);
    // Save reset preferences to localStorage
    localStorage.setItem('clientColumnPreferences', JSON.stringify(resetColumns));
    // Show save feedback
    showTemporarySaveFeedback();
  };
  // Fetch clients from API
  const fetchClients = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await api.get('/clients');
      const clientData = (response.data.data || []).filter((client: Client) => !client.isDeleted);
      console.log('Filtered clients:', clientData.length, 'Total clients:', response.data.data.length);
      setClients(clientData);
      setFilteredClients(clientData); // Initialize filteredClients at the same time
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to load clients');
      console.error('Error fetching clients:', err);
      setClients([]);
      setFilteredClients([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Apply search filter to clients
  const applyFilters = () => {
    if (!Array.isArray(clients)) {
      setFilteredClients([]);
      return;
    }
    
    if (!searchTerm) {
      setFilteredClients(clients);
      return;
    }
    
    const term = searchTerm.toLowerCase();
    const filtered = clients.filter(client => 
      client.name.toLowerCase().includes(term) ||
      (client.email?.toLowerCase() || '').includes(term) ||
      (client.phone?.toLowerCase() || '').includes(term) ||
      (client.address?.toLowerCase() || '').includes(term)
    );
    
    setFilteredClients(filtered);
    setCurrentPage(1); // Reset to first page when filters change
  };

  // Get current page of clients
  const getCurrentClients = (): Client[] => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return filteredClients.slice(indexOfFirstItem, indexOfLastItem);
  };

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: checked
    }));
  };

  // Handle address selection from Google Places autocomplete
  const handleAddressSelect = (addressDetails: AddressDetails) => {
    setFormData(prev => ({
      ...prev,
      address: addressDetails.streetAddress,
      city: addressDetails.city,
      region: addressDetails.state,
      postalCode: addressDetails.postalCode,
      country: addressDetails.country,
    }));
  };

  // Clear form data
  const handleClear = () => {
    setFormData({
      firstName: '',
      lastName: '',
      companyName: '',
      phone: '',
      phoneExt: '',
      secondaryPhone: '',
      secondaryPhoneExt: '',
      email: '',
      adSource: '',
      allowBilling: false,
      address: '',
      unit: '',
      city: '',
      region: '',
      postalCode: '',
      country: '',
      mapLocation: '',
    });
  };

  // Function to handle opening edit mode
  const handleEdit = (client: Client) => {
    setSelectedClient(client);
    setFormData({
      firstName: client.name,
      lastName: '',
      companyName: client.company?.name || '',
      phone: client.phone || '',
      phoneExt: '',
      secondaryPhone: '',
      secondaryPhoneExt: '',
      email: client.email || '',
      adSource: '',
      allowBilling: false,
      address: client.address || '',
      unit: '',
      city: client.city || '',
      region: '',
      postalCode: client.zipCode || '',
      country: '',
      mapLocation: '',
    });
    setIsAddModalOpen(true);
  };

  // Reset form and close modal
  const resetForm = () => {
    setSelectedClient(null);
    setFormData({
      firstName: '',
      lastName: '',
      companyName: '',
      phone: '',
      phoneExt: '',
      secondaryPhone: '',
      secondaryPhoneExt: '',
      email: '',
      adSource: '',
      allowBilling: false,
      address: '',
      unit: '',
      city: '',
      region: '',
      postalCode: '',
      country: '',
      mapLocation: '',
    });
    setIsAddModalOpen(false);
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('token');

    // Compose the name field for the API
    let name = formData.companyName?.trim();
    if (!name) {
      name = `${formData.firstName?.trim() || ''} ${formData.lastName?.trim() || ''}`.trim();
    }
    if (!name) {
      toast.error('Name is required');
      return;
    }    // Prepare payload for API
    const payload: any = {
      name,
      email: formData.email || undefined,
      phone: formData.phone || undefined,
      address: formData.address || undefined,
      unit: formData.unit || undefined,
      city: formData.city || undefined,
      state: formData.region || undefined, // Map region to state field
      zipCode: formData.postalCode || undefined, // Map postalCode to zipCode field
      country: formData.country || undefined,
      notes: "" // Empty string for now, you can add notes field later
    };

    try {
      if (selectedClient) {
        await api.put(`/clients/${selectedClient.id}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Client updated successfully');
      } else {
        await api.post('/clients', payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Client created successfully');
      }
      fetchClients();
      resetForm();    } catch (err) {
      const apiError = err as APIError;
      let errorMessage = apiError.message || 'Failed to save client';
        // Check for validation errors
      if (apiError.data?.errors) {
        const validationErrors = apiError.data.errors;
        const errorMessages = Object.entries(validationErrors)
          .map(([field, errors]) => {
            const errorArray = Array.isArray(errors) ? errors : [errors];
            return `${field}: ${errorArray.join(', ')}`;
          })
          .join('; ');
        errorMessage = `Validation errors: ${errorMessages}`;
      }
      
      toast.error(errorMessage);
      setError(errorMessage);
      console.error('Error saving client:', err);
    }
  };

  // Export clients to CSV
  const exportToCSV = () => {
    // Only include visible columns
    const visibleColumnIds = visibleColumns
      .filter(col => col.selected && col.id !== 'actions')
      .map(col => col.id);
    
    // Create CSV header row
    const headers = visibleColumns
      .filter(col => col.selected && col.id !== 'actions')
      .map(col => col.header);
    
    // Create CSV content
    let csvContent = headers.join(',') + '\n';
    
    filteredClients.forEach(client => {
      const row = visibleColumnIds.map(colId => {
        switch(colId) {
          case 'id':
            return client.id;
          case 'name':
            return `"${client.name}"`; // Wrap in quotes to handle commas
          case 'email':
            return `"${client.email || ''}"`; 
          case 'company':
            return `"${client.company?.name || ''}"`;
          case 'address':
            return `"${client.address || ''}"`;
          case 'phone':
            return client.phone || '';
          case 'createdAt':
            return formatDate(client.createdAt);
          default:
            return '';
        }
      });
      csvContent += row.join(',') + '\n';
    });
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `clients_export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Check if client has no jobs
  const hasNoJobs = (client: Client): boolean => {
    return !client.jobs || client.jobs.length === 0;
  };

  // Table columns
  const columns = visibleColumns.filter(col => col.selected).map(col => {
    switch (col.id) {      case 'id':
        return { 
          header: 'Client #', 
          accessor: (client: Client) => (
            <span className="font-medium">#{client.clientNumber}</span>
          )
        };
      case 'name':
        return { 
          header: 'Name', 
          accessor: (client: Client) => (
            <div className={hasNoJobs(client) ? 'text-orange-600' : ''}>
              <div className="font-medium">{client.name}</div>
              {client.email && (
                <div className="text-sm text-gray-500 truncate max-w-xs">
                  {client.email}
                </div>
              )}
            </div>
          )
        };
      case 'email':
        return { 
          header: 'Email', 
          accessor: (client: Client) => client.email || 'N/A'
        };
      case 'company':
        return { 
          header: 'Company', 
          accessor: (client: Client) => client.company?.name || 'N/A'
        };
      case 'address':
        return { 
          header: 'Address', 
          accessor: (client: Client) => (
            <div className="truncate max-w-xs" title={client.address || ''}>
              {client.address || 'N/A'}
            </div>
          )
        };
      case 'phone':
        return { 
          header: 'Phone', 
          accessor: (client: Client) => (
            <div className="text-right md:text-left">
              {client.phone ? (
                <a href={`tel:${client.phone}`} className="text-blue-600 hover:underline">
                  {client.phone}
                </a>
              ) : 'N/A'}
            </div>
          )
        };
      case 'createdAt':
        return { 
          header: 'Created At', 
          accessor: (client: Client) => (
            <div className="text-right whitespace-nowrap">
              {formatDate(client.createdAt)}
            </div>
          )
        };
      case 'actions':
        return { 
          header: 'Actions', 
          accessor: (client: Client) => (
            <div className="flex space-x-2 justify-end">
              <Button 
                variant="secondary" 
                size="sm"
                onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                  e.stopPropagation();
                  history.push(`/clients/${client.id}`);
                }}
              >
                View
              </Button>
              <Button 
                variant="primary" 
                size="sm"
                onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                  e.stopPropagation();
                  handleEdit(client);
                }}
              >
                Edit
              </Button>
            </div>
          )
        };
      default:
        return { header: col.header, accessor: (client: Client) => 'N/A' };
    }
  });
  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div className="flex items-center mb-4 md:mb-0">
          <div className="bg-indigo-50 p-2 rounded-lg mr-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
            <p className="text-sm text-gray-500">Manage your client relationships</p>
          </div>
        </div>
        <div className="flex space-x-2">
          <Button 
            variant="secondary"
            onClick={exportToCSV}
            className="shadow-sm border border-gray-300 bg-white"
          >
            <span className="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export CSV
            </span>
          </Button>
          <Button onClick={() => setIsAddModalOpen(true)} className="shadow-sm">
            <span className="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Add Client
            </span>
          </Button>
        </div>
      </div>
      
      {error && (
        <div className="mb-4 p-4 bg-red-50 text-red-800 rounded-lg border border-red-200 shadow-sm">
          <div className="flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        </div>      )}
      
      {/* Client Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex justify-between items-start">
            <div className="bg-indigo-50 p-2 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {clients.length}
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-sm font-medium text-gray-600">Total Clients</h3>
            <div className="mt-1 text-xs text-gray-500">All clients in your database</div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex justify-between items-start">
            <div className="bg-green-50 p-2 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {clients.filter(client => client.jobs && client.jobs.length > 0).length}
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-sm font-medium text-gray-600">Active Clients</h3>
            <div className="mt-1 text-xs text-gray-500">Clients with at least one job</div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex justify-between items-start">
            <div className="bg-orange-50 p-2 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {clients.filter(client => !client.jobs || client.jobs.length === 0).length}
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-sm font-medium text-gray-600">Inactive Clients</h3>
            <div className="mt-1 text-xs text-gray-500">Clients with no jobs</div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex justify-between items-start">
            <div className="bg-blue-50 p-2 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {clients.filter(client => client.email && client.email.trim() !== '').length}
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-sm font-medium text-gray-600">Clients with Email</h3>
            <div className="mt-1 text-xs text-gray-500">For email marketing campaigns</div>
          </div>
        </div>
      </div>
      
      {/* Search and filters */}
      <div className="mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-grow">
          <Input
            placeholder="Search clients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </div>
        
        <div className="flex items-center">
          {/* Column filter button */}
          <div className="relative" ref={columnFilterRef}>
            <Button
              variant="secondary"
              onClick={(e) => {
                e.preventDefault();
                setIsColumnFilterOpen(!isColumnFilterOpen);
              }}
            >
              <span className="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                Fields
              </span>
            </Button>
            
            {/* Column filter dropdown */}
            {isColumnFilterOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg z-10 p-4 border border-gray-200">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-sm font-semibold">Show/Hide Fields</h3>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={resetColumnVisibility}
                  >
                    Reset
                  </Button>
                </div>
                <div className="text-xs text-gray-500 mb-2">
                  Your column preferences will be saved automatically.
                  {showSaveFeedback && (
                    <span className="ml-1 text-green-600 font-medium animate-pulse">
                      ✓ Saved!
                    </span>
                  )}
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {visibleColumns.map(column => (
                    <div key={column.id} className="py-1">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={column.selected}
                          onChange={() => toggleColumnVisibility(column.id)}
                          className="form-checkbox h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">{column.header}</span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">        <Table
          columns={columns}
          data={getCurrentClients()}
          isLoading={isLoading}          onRowClick={(client) => {
            history.push(`/clients/${client.clientNumber}`);
          }}
        />
      </div>
      
      {/* Pagination */}
      {!isLoading && filteredClients.length > 0 && (
        <div className="mt-4 flex flex-col md:flex-row items-center justify-between">
          <div className="mb-4 md:mb-0">
            <span className="text-sm text-gray-700">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredClients.length)} of {filteredClients.length} clients
            </span>
          </div>
          
          <div className="flex items-center space-x-2">
            <select
              value={itemsPerPage}
              onChange={(e) => setItemsPerPage(Number(e.target.value) as PaginationOption)}
              className="form-select rounded-md border-gray-300 py-1 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              {paginationOptions.map(option => (
                <option key={option} value={option}>
                  {option} per page
                </option>
              ))}
            </select>
            
            <div className="flex">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredClients.length / itemsPerPage)))}
                disabled={currentPage >= Math.ceil(filteredClients.length / itemsPerPage)}
                className="px-3 py-1 rounded-r-md border border-gray-300 border-l-0 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Empty state */}
      {!isLoading && filteredClients.length === 0 && (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No clients found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchTerm 
              ? `No clients matching "${searchTerm}" found.` 
              : 'Get started by creating a new client.'}
          </p>
          <div className="mt-6">
            <Button onClick={() => setIsAddModalOpen(true)}>
              + Add Client
            </Button>
          </div>
        </div>
      )}
      
      {/* Client Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[95vh] overflow-hidden shadow-2xl transform transition-all">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-green-600 to-teal-600 text-white p-8">
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="p-3 bg-white bg-opacity-20 rounded-xl mr-4">
                    {selectedClient ? (
                      <PencilIcon className="w-8 h-8 text-white" />
                    ) : (
                      <PlusIcon className="w-8 h-8 text-white" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">
                      {selectedClient ? 'Edit Client' : 'Add New Client'}
                    </h2>
                    <p className="text-green-100 mt-1">
                      {selectedClient ? 'Update client details' : 'Create a new client profile'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={resetForm}
                  className="text-white hover:bg-white hover:bg-opacity-20 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-green-600 rounded-xl p-2"
                >
                  <XIcon className="w-8 h-8" />
                </button>
              </div>
            </div>
              {/* Modal Body */}
            <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
              <div className="p-8">
                <ClientForm
                  formData={formData}
                  onChange={handleInputChange}
                  onCheckboxChange={handleCheckboxChange}
                  onSubmit={handleSubmit}
                  onCancel={resetForm}
                  onClear={handleClear}
                  isEditing={!!selectedClient}
                  apiKey={PLACES_API_KEY}
                  onAddressSelect={handleAddressSelect}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientsPage;
