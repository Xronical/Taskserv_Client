import React, { useState, useEffect, useRef } from 'react';
import { api } from '../utils/apiConfig';
import { Table } from '../components/Table';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { APIError } from '../utils/apiTypes';
import { Link, useHistory } from 'react-router-dom';
import { EstimateStatus } from '../types/estimate';
import { EstimateForm, EstimateFormData } from '../components/EstimateForm';
import { Client, Job, Estimate } from '../types/models';

// EstimateCard Component
interface EstimateCardProps {
  estimate: Estimate;
  onStatusChange: (estimateId: number, status: EstimateStatus) => void;
  onSelect: () => void;
  isSelected: boolean;
  onClick: () => void;
}

const EstimateCard: React.FC<EstimateCardProps> = ({ 
  estimate, 
  onStatusChange, 
  onSelect, 
  isSelected, 
  onClick 
}) => {
  const history = useHistory();
  const getStatusIcon = (status: EstimateStatus) => {
    switch (status) {
      case EstimateStatus.Unsent:
        return <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />;
      case EstimateStatus.Pending:
        return <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />;
      case EstimateStatus.Approved:
        return <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />;
      case EstimateStatus.Declined:
        return <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />;
      case EstimateStatus.Won:
        return <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />;
      default:
        return <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />;
    }
  };
  return (
    <div 
      className={`bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-white/30 p-6 transition-all duration-300 hover:shadow-2xl hover:border-blue-300/50 transform hover:-translate-y-2 hover:scale-[1.02] cursor-pointer ${
        isSelected ? 'ring-2 ring-blue-500/50 ring-opacity-75 bg-blue-50/50' : ''
      }`}
      onClick={onClick}
    >
      {/* Header with checkbox and status */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className="form-checkbox h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 mr-3"
          />
          <div>
            <h3 className="font-semibold text-slate-800 text-lg">
              {formatEstimateId(estimate.id)}
            </h3>
            <p className="text-slate-600 text-sm mt-1 line-clamp-2">
              {estimate.title}
            </p>
          </div>
        </div>
        
        <div className="relative group">
          <span 
            className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center ${statusColors[estimate.status]}`}
            onClick={(e) => e.stopPropagation()}
          >
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {getStatusIcon(estimate.status)}
            </svg>
            {estimate.status}
          </span>
        </div>
      </div>

      {/* Client Info */}
      <div className="mb-4">
        <div className="flex items-center text-sm text-slate-600">
          <svg className="w-4 h-4 mr-2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span className="font-medium">
            {estimate.client?.name || 'No client'}
          </span>
        </div>
        {estimate.client?.email && (
          <div className="text-xs text-slate-500 ml-6 mt-1">
            {estimate.client.email}
          </div>
        )}
      </div>

      {/* Amount and Date */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-2xl font-bold text-slate-800">
            {formatCurrency(estimate.total)}
          </div>
          <div className="text-xs text-slate-500">
            Created {formatDate(estimate.createdAt)}
          </div>
        </div>
      </div>      {/* Job Reference if exists */}
      {estimate.jobs && estimate.jobs.length > 0 && (
        <div className="mb-4 p-3 bg-gradient-to-r from-blue-50/80 to-indigo-50/80 backdrop-blur-sm rounded-xl border border-blue-200/50 shadow-sm">
          <div className="flex items-center text-sm">
            <svg className="w-4 h-4 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            <span className="text-blue-700 font-medium">
              Job: {estimate.jobs[0].jobReference || estimate.jobs[0].id}
            </span>
          </div>
        </div>
      )}      {/* Footer Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-100/60">
        <div className="text-xs text-slate-500">
          {estimate.creator && `by ${estimate.creator.name}`}
        </div>
        <div className="flex space-x-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              history.push(`/estimates/${estimate.id}/edit`);
            }}
            className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 hover:bg-blue-50/80 backdrop-blur-sm rounded-lg transition-all duration-200 hover:scale-105"
          >
            Edit
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              // Add view action
            }}
            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-50/80 backdrop-blur-sm rounded-lg transition-all duration-200 hover:scale-105"
          >
            View
          </button>
        </div>
      </div>
    </div>
  );
};

// Utility functions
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

const formatEstimateId = (id: number): string => {
  const prefix = Math.floor(id / 100) * 100;
  return `${prefix}-${id % 100}`;
};

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

// Enhanced status color mappings for modern UI badges
const statusColors = {
  [EstimateStatus.Unsent]: 'bg-gradient-to-r from-slate-50 to-gray-50 text-slate-600 border border-slate-200 shadow-sm',
  [EstimateStatus.Pending]: 'bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-700 border border-amber-200 shadow-sm',
  [EstimateStatus.Approved]: 'bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 border border-emerald-200 shadow-sm',
  [EstimateStatus.Declined]: 'bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border border-red-200 shadow-sm',
  [EstimateStatus.Won]: 'bg-gradient-to-r from-teal-50 to-cyan-50 text-teal-700 border border-teal-200 shadow-sm',
  [EstimateStatus.Archived]: 'bg-gradient-to-r from-gray-50 to-slate-50 text-gray-600 border border-gray-200 shadow-sm',
};

// Status gradient mappings for active cards
const getStatusGradient = (status: EstimateStatus): string => {
  switch (status) {
    case EstimateStatus.Unsent:
      return 'bg-gradient-to-br from-slate-500 to-slate-600 text-white shadow-lg';
    case EstimateStatus.Pending:
      return 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg';
    case EstimateStatus.Approved:
      return 'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-lg';
    case EstimateStatus.Declined:
      return 'bg-gradient-to-br from-red-500 to-red-600 text-white shadow-lg';
    case EstimateStatus.Won:
      return 'bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-lg';
    case EstimateStatus.Archived:
      return 'bg-gradient-to-br from-gray-500 to-slate-600 text-white shadow-lg';
    default:
      return 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg';
  }
};

// Pagination options
type PaginationOption = 10 | 25 | 50;
const paginationOptions: PaginationOption[] = [10, 25, 50];

const EstimatesPage: React.FC = () => {
  // State management
  const history = useHistory();
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [filteredEstimates, setFilteredEstimates] = useState<Estimate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeStatus, setActiveStatus] = useState<EstimateStatus | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<PaginationOption>(10);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEstimates, setSelectedEstimates] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const [isChangeStatusModalOpen, setIsChangeStatusModalOpen] = useState(false);  const [newStatus, setNewStatus] = useState<EstimateStatus>(EstimateStatus.Unsent);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [showCompletedJobs, setShowCompletedJobs] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [formData, setFormData] = useState<EstimateFormData>({
    title: '',
    description: '',
    status: EstimateStatus.Unsent,
    clientId: 0, // This will be validated before submission
    total: 0,
    items: [],
    termsAndConditions: '',
  });
  
  // Refs
  const actionsDropdownRef = useRef<HTMLDivElement>(null);

  // Close the actions dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (actionsDropdownRef.current && !actionsDropdownRef.current.contains(event.target as Node)) {
        setIsActionsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Fetch estimates and clients on component mount
  useEffect(() => {
    fetchEstimates();
    fetchClients();
  }, []);

  // Apply filters when estimates, activeStatus, searchTerm, or showCompletedJobs changes
  useEffect(() => {
    if (Array.isArray(estimates)) {
      applyFilters();
    }
  }, [estimates, activeStatus, searchTerm, showCompletedJobs]);

  // Reset selected estimates when filtered estimates change
  useEffect(() => {
    setSelectedEstimates([]);
    setSelectAll(false);
  }, [filteredEstimates]);

  // Fetch estimates from API
  const fetchEstimates = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await api.get('/estimates');
      const estimateData = response.data || [];
      setEstimates(estimateData);
      setFilteredEstimates(estimateData);
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to load estimates');
      console.error('Error fetching estimates:', err);
      setEstimates([]);
      setFilteredEstimates([]);
    } finally {
      setIsLoading(false);
    }
  };
  // Fetch clients for the form
  const fetchClients = async () => {
    try {
      const response = await api.get('/clients');
      // Check if response has the expected structure
      if (response.data && response.data.data && Array.isArray(response.data.data)) {
        setClients(response.data.data);
      } else {
        console.error('Invalid clients data received:', response.data);
        setClients([]);
      }
    } catch (err) {
      console.error('Error fetching clients:', err);
      setClients([]);
    }
  };

  // Apply filters to estimates
  const applyFilters = () => {
    if (!Array.isArray(estimates)) {
      setFilteredEstimates([]);
      return;
    }
    
    let result = [...estimates];
    
    // Filter by status
    if (activeStatus !== 'All') {
      result = result.filter(estimate => estimate.status === activeStatus);
    }
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(estimate => 
        estimate.title.toLowerCase().includes(term) ||
        (estimate.description || '').toLowerCase().includes(term) ||
        (estimate.client?.name || '').toLowerCase().includes(term) ||
        (estimate.client?.email || '').toLowerCase().includes(term) ||
        formatEstimateId(estimate.id).toLowerCase().includes(term)
      );
    }
    
    // Filter by completed jobs flag
    if (!showCompletedJobs) {
      result = result.filter(estimate => {
        if (!estimate.jobs || estimate.jobs.length === 0) return true;
        // Assuming there's some property indicating a job is completed
        // This may need adjustment based on your actual data structure
        return !estimate.jobs.some(job => job.status === 'Completed');
      });
    }
    
    setFilteredEstimates(result);
    setCurrentPage(1); // Reset to first page when filters change
  };

  // Handle status tab change
  const handleStatusChange = (status: EstimateStatus | 'All') => {
    setActiveStatus(status);
  };

  // Get current page of estimates
  const getCurrentEstimates = (): Estimate[] => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return filteredEstimates.slice(indexOfFirstItem, indexOfLastItem);
  };

  // Calculate status summary statistics
  const getStatusSummary = () => {
    const summary = Object.values(EstimateStatus).map(status => {
      const estimatesInStatus = estimates.filter(estimate => estimate.status === status);
      const totalAmount = estimatesInStatus.reduce((sum, estimate) => {
        return sum + estimate.total;
      }, 0);
      
      return {
        status,
        count: estimatesInStatus.length,
        amount: totalAmount
      };
    });
    
    return summary;
  };
  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Convert numeric fields to numbers
    if (name === 'total' || name === 'clientId') {
      setFormData(prev => ({
        ...prev,
        [name]: value === '' ? (name === 'clientId' ? 0 : 0) : Number(value)
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };
  // Handle form submission for creating a new estimate
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate client selection
    if (!formData.clientId || formData.clientId === 0) {
      setError('Please select a client');
      return;
    }
    
    // Ensure we have at least one item as required by the API
    const dataToSubmit = {
      ...formData,
      // Create at least one default item if none exist
      items: formData.items.length === 0 ? [
        {
          name: formData.title || 'Default Item',
          quantity: 1,
          price: formData.total || 0,
          tax: 0
        }
      ] : formData.items
    };
      try {
      await api.post('/estimates', dataToSubmit);
      fetchEstimates(); // Refresh estimate list
      setIsModalOpen(false); // Close modal
      // Reset form
      setFormData({
        title: '',
        description: '',
        status: EstimateStatus.Unsent,
        clientId: 0,
        total: 0,
        items: [],
        termsAndConditions: '',
      });
    } catch (err) {
      const apiError = err as APIError;
      
      // Handle validation errors specially
      if (apiError.data && apiError.data.errors) {
        // If the API returns a structured error, display it in a readable format
        const errorMessages = Array.isArray(apiError.data.errors) 
          ? apiError.data.errors.map((e: any) => e.message || e).join(', ')
          : Object.entries(apiError.data.errors)
              .map(([field, errors]) => `${field}: ${errors}`)
              .join(', ');
        
        setError(`Validation error: ${errorMessages}`);
      } else {
        setError(apiError.message || 'Failed to create estimate');
      }
      
      console.error('Error creating estimate:', err);
    }
  };

  // Toggle estimate selection
  const toggleEstimateSelection = (estimateId: number) => {
    setSelectedEstimates(prev => {
      if (prev.includes(estimateId)) {
        return prev.filter(id => id !== estimateId);
      } else {
        return [...prev, estimateId];
      }
    });
  };

  // Toggle select all estimates on current page
  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedEstimates([]);
    } else {
      const currentEstimateIds = getCurrentEstimates().map(estimate => estimate.id);
      setSelectedEstimates(currentEstimateIds);
    }
    setSelectAll(!selectAll);
  };

  // Change status of a single estimate
  const changeEstimateStatus = async (estimateId: number, status: EstimateStatus) => {
    try {
      await api.patch(`/estimates/${estimateId}`, { status });
      fetchEstimates(); // Refresh estimate list
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to update estimate');
      console.error('Error updating estimate:', err);
    }
  };

  // Bulk change status of selected estimates
  const bulkChangeStatus = async () => {
    try {
      await Promise.all(
        selectedEstimates.map(estimateId => 
          api.patch(`/estimates/${estimateId}`, { status: newStatus })
        )
      );
      fetchEstimates(); // Refresh estimate list
      setIsChangeStatusModalOpen(false);
      setSelectedEstimates([]);
      setSelectAll(false);
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to update estimates');
      console.error('Error updating estimates:', err);
    }
  };

  // Bulk delete selected estimates
  const bulkDeleteEstimates = async () => {
    try {
      await Promise.all(
        selectedEstimates.map(estimateId => 
          api.delete(`/estimates/${estimateId}`)
        )
      );
      fetchEstimates(); // Refresh estimate list
      setIsDeleteModalOpen(false);
      setSelectedEstimates([]);
      setSelectAll(false);
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to delete estimates');
      console.error('Error deleting estimates:', err);
    }
  };

  // Export estimates to CSV
  const exportToCSV = () => {
    // Define CSV headers
    const headers = [
      'Estimate ID',
      'Title',
      'Client',
      'Email',
      'Status',
      'Total',
      'Created At',
      'Updated At'
    ];
    
    // Create CSV content
    let csvContent = headers.join(',') + '\n';
    
    filteredEstimates.forEach(estimate => {
      const row = [
        formatEstimateId(estimate.id),
        `"${estimate.title}"`, // Wrap in quotes to handle commas
        `"${estimate.client?.name || ''}"`,
        `"${estimate.client?.email || ''}"`,
        estimate.status,
        estimate.total.toString(),
        formatDate(estimate.createdAt),
        formatDate(estimate.updatedAt)
      ];
      csvContent += row.join(',') + '\n';
    });
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `estimates_export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Count how many estimates are in each status
  const statusCounts = Object.values(EstimateStatus).reduce((acc, status) => {
    acc[status] = estimates.filter(estimate => estimate.status === status).length;
    return acc;
  }, {} as Record<string, number>);
  
  // Calculate total worth per status
  const statusWorth = Object.values(EstimateStatus).reduce((acc, status) => {
    acc[status] = estimates
      .filter(estimate => estimate.status === status)
      .reduce((sum, estimate) => sum + estimate.total, 0);
    return acc;
  }, {} as Record<string, number>);

  // Format job reference for display
  const formatJobReference = (job?: Job) => {
    if (!job) return 'N/A';
    return job.jobReference ? `Job - ${job.jobReference}` : `Job - ${job.id}`;
  };

  // Column definitions for the table
  const columns = [
    { 
      header: (
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={selectAll}
            onChange={toggleSelectAll}
            className="form-checkbox h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
          />
          <span className="ml-2">Estimate</span>
        </div>
      ),
      accessor: (estimate: Estimate) => (
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={selectedEstimates.includes(estimate.id)}
            onChange={() => toggleEstimateSelection(estimate.id)}
            className="form-checkbox h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
          />
          <span className="ml-2 font-medium">{formatEstimateId(estimate.id)}</span>
          <div className="ml-2 text-sm text-gray-500 truncate">{estimate.title}</div>
        </div>
      )
    },
    { 
      header: 'Client', 
      accessor: (estimate: Estimate) => (
        <div>
          <div className="font-medium">{estimate.client?.name || 'N/A'}</div>
          {estimate.client?.email && (
            <div className="text-sm text-gray-500 truncate max-w-xs">{estimate.client.email}</div>
          )}
        </div>
      )
    },
    { 
      header: 'Created', 
      accessor: (estimate: Estimate) => (
        <div>
          <div>{formatDate(estimate.createdAt)}</div>
          {estimate.creator && (
            <div className="text-sm text-gray-500">Added by {estimate.creator.name}</div>
          )}
          {estimate.status === EstimateStatus.Won && (
            <div className="text-sm text-teal-600">
              Updated: {formatDate(estimate.updatedAt)}
            </div>
          )}
        </div>
      )
    },
    { 
      header: 'Amount', 
      accessor: (estimate: Estimate) => (
        <div className="font-medium">{formatCurrency(estimate.total)}</div>
      )
    },
    { 
      header: 'Status', 
      accessor: (estimate: Estimate) => (
        <div className="relative group">
          <span 
            className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[estimate.status]} cursor-pointer`}
            onClick={(e) => {
              e.stopPropagation();
              // Toggle dropdown
              const dropdown = e.currentTarget.nextElementSibling as HTMLElement;
              dropdown.classList.toggle('hidden');
            }}
          >
            {estimate.status}
          </span>
          
          {/* Status dropdown */}
          <div className="hidden absolute left-0 mt-2 w-40 bg-white rounded-md shadow-lg z-10 py-1 border border-gray-200">
            {Object.values(EstimateStatus).map(status => (
              <button
                key={status}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                onClick={(e) => {
                  e.stopPropagation();
                  changeEstimateStatus(estimate.id, status);
                  // Hide dropdown
                  (e.currentTarget.parentElement as HTMLElement).classList.add('hidden');
                }}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      )
    },
    { 
      header: 'Source', 
      accessor: (estimate: Estimate) => {
        const job = estimate.jobs && estimate.jobs.length > 0 ? estimate.jobs[0] : undefined;
        return (
          <div>            {job ? (
              <Link 
                to={`/jobs/${job.jobNumber}`} 
                className="text-blue-600 hover:underline"
                onClick={(e) => e.stopPropagation()}
              >
                {formatJobReference(job)}
              </Link>
            ) : (
              <span className="text-gray-500">No job</span>
            )}
          </div>
        );
      }
    },
    { 
      header: 'Actions', 
      accessor: (estimate: Estimate) => (
        <div className="flex space-x-2 justify-end">
          <Button 
            variant="secondary" 
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              // View estimate details (to be implemented)
              console.log('View estimate:', estimate.id);
            }}
          >
            View
          </Button>
          <Button 
            variant="primary" 
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              // Edit estimate (to be implemented)
              console.log('Edit estimate:', estimate.id);
            }}
          >
            Edit
          </Button>        </div>
      )
    }
  ];
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">      <div className="px-4 py-6 sm:px-6 lg:px-8 max-w-full mx-auto">
        {/* Enhanced Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8">
          <div className="mb-6 lg:mb-0">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent mb-2">
              Estimates
            </h1>
            <p className="text-slate-600 text-lg">
              Manage and track your project estimates
            </p>
          </div>
          
          <div className="flex flex-wrap gap-3">            {/* Enhanced View Toggle with Glass Morphism */}
            <div className="bg-white/70 backdrop-blur-xl rounded-2xl p-1.5 shadow-lg border border-white/20">
              <button
                onClick={() => setViewMode('cards')}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-105 ${
                  viewMode === 'cards'
                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-800'
                }`}
              >
                <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                Cards
              </button>              <button
                onClick={() => setViewMode('table')}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-105 ${
                  viewMode === 'table'
                    ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-800'
                }`}
              >
                <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18M9 6h6m-6 12h6" />
                </svg>
                Table
              </button>
            </div>

            {selectedEstimates.length > 0 && (
              <div className="relative" ref={actionsDropdownRef}>                <Button 
                  variant="secondary"
                  onClick={() => setIsActionsOpen(!isActionsOpen)}
                  className="bg-white/70 backdrop-blur-sm hover:bg-white/80 border-white/30 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                  </svg>
                  Actions ({selectedEstimates.length})
                </Button>
                  {isActionsOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl z-10 py-2 border border-white/30">
                    <button
                      className="block w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-white/60 hover:backdrop-blur-sm transition-all duration-200 font-medium"
                      onClick={() => {
                        setIsChangeStatusModalOpen(true);
                        setIsActionsOpen(false);
                      }}
                    >
                      <svg className="w-4 h-4 inline mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                      </svg>
                      Change Status
                    </button>                    <button
                      className="block w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50/80 hover:backdrop-blur-sm transition-all duration-200 font-medium"
                      onClick={() => {
                        setIsDeleteModalOpen(true);
                        setIsActionsOpen(false);
                      }}
                    >
                      <svg className="w-4 h-4 inline mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete Selected
                    </button>
                  </div>
                )}
              </div>
            )}
                <Button 
              variant="secondary"
              onClick={exportToCSV}
              className="bg-white/70 backdrop-blur-sm hover:bg-white/80 border-white/30 shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export
            </Button>
            
            <Button onClick={() => {
              setError(null);
              setIsModalOpen(true);
            }}
            className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Add Estimate
            </Button>
          </div>        </div>
      
        {/* Enhanced Status Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mb-8">
          <div 
            className={`p-4 rounded-xl cursor-pointer transition-all duration-300 transform hover:scale-105 ${
              activeStatus === 'All' 
                ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg' 
                : 'bg-white border border-slate-200 hover:border-blue-300 hover:shadow-md'
            }`}
            onClick={() => handleStatusChange('All')}
          >
            <div className="text-center">
              <div className={`text-2xl font-bold ${activeStatus === 'All' ? 'text-white' : 'text-slate-700'}`}>
                {estimates.length}
              </div>
              <div className={`text-sm font-medium ${activeStatus === 'All' ? 'text-blue-100' : 'text-slate-600'}`}>
                All Estimates
              </div>
              <div className={`text-xs mt-1 ${activeStatus === 'All' ? 'text-blue-200' : 'text-slate-500'}`}>
                {formatCurrency(estimates.reduce((sum, est) => sum + est.total, 0))}
              </div>
            </div>
          </div>
          
          {Object.values(EstimateStatus).map(status => {
            const statusEstimates = estimates.filter(est => est.status === status);
            const statusTotal = statusEstimates.reduce((sum, est) => sum + est.total, 0);
            const isActive = activeStatus === status;
            
            return (
              <div 
                key={status}
                className={`p-4 rounded-xl cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                  isActive
                    ? getStatusGradient(status)
                    : 'bg-white border border-slate-200 hover:border-blue-300 hover:shadow-md'
                }`}
                onClick={() => handleStatusChange(status)}
              >
                <div className="text-center">
                  <div className={`text-2xl font-bold ${isActive ? 'text-white' : 'text-slate-700'}`}>
                    {statusEstimates.length}
                  </div>
                  <div className={`text-sm font-medium ${isActive ? 'text-white opacity-90' : 'text-slate-600'}`}>
                    {status}
                  </div>
                  <div className={`text-xs mt-1 ${isActive ? 'text-white opacity-80' : 'text-slate-500'}`}>
                    {formatCurrency(statusTotal)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>        {error && (
          <div className="mb-6 p-4 bg-gradient-to-r from-red-50/80 to-rose-50/80 backdrop-blur-sm border border-red-200/50 rounded-2xl text-red-700 shadow-lg">
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-3 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          </div>
        )}
          {/* Enhanced Search and Filters with Glass Morphism */}
        <div className="mb-8 bg-white/70 backdrop-blur-xl rounded-2xl shadow-lg border border-white/20 p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-grow">
              <div className="relative">
                <div className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <Input
                  placeholder="Search estimates by title, client, or ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 pr-4 py-4 rounded-2xl border-white/30 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 bg-white/80 backdrop-blur-sm transition-all duration-200 text-slate-700 placeholder:text-slate-500"
                />
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative">
                <select
                  className="px-4 py-4 rounded-2xl border-white/30 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 bg-white/80 backdrop-blur-sm text-slate-700 font-medium min-w-[140px] appearance-none cursor-pointer"
                  value={activeStatus}
                  onChange={(e) => handleStatusChange(e.target.value as EstimateStatus | 'All')}
                >
                  <option value="All">All Statuses</option>
                  {Object.values(EstimateStatus).map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                  <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
              
              <div className="flex items-center bg-gradient-to-r from-slate-50/80 to-slate-100/80 backdrop-blur-sm rounded-2xl px-4 py-4 border border-white/30">
                <input
                  type="checkbox"
                  id="showCompletedJobs"
                  checked={showCompletedJobs}
                  onChange={() => setShowCompletedJobs(!showCompletedJobs)}
                  className="form-checkbox h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <label htmlFor="showCompletedJobs" className="ml-3 text-sm text-slate-700 font-medium">
                  Show completed jobs
                </label>
              </div>
            </div>
          </div>
        </div>          {/* Main Content Area with Enhanced Glass Morphism */}
        {viewMode === 'table' ? (
          /* Table View with Glass Morphism */
          <div className="w-full bg-white/70 backdrop-blur-xl rounded-3xl shadow-xl border border-white/20 overflow-hidden">
            <Table
              columns={columns}
              data={getCurrentEstimates()}
              isLoading={isLoading}
              onRowClick={(estimate) => history.push(`/estimates/${estimate.id}`)}
            />
          </div>
        ) : (
          /* Cards View */
          <div className="w-full space-y-6">
            {!isLoading && getCurrentEstimates().length === 0 ? (              <div className="text-center py-16">
                <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/30 p-12 max-w-md mx-auto">
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                    <svg className="w-10 h-10 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-slate-700 mb-3">No estimates found</h3>
                  <p className="text-slate-500 mb-6">
                    {searchTerm || activeStatus !== 'All' || showCompletedJobs
                      ? 'Try adjusting your search or filters'
                      : 'Get started by creating your first estimate'}
                  </p>
                  <Button onClick={() => {
                    setError(null);
                    setIsModalOpen(true);
                  }}
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Create Estimate
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
                {getCurrentEstimates().map((estimate) => (
                  <EstimateCard 
                    key={estimate.id} 
                    estimate={estimate} 
                    onStatusChange={changeEstimateStatus}
                    onSelect={() => toggleEstimateSelection(estimate.id)}
                    isSelected={selectedEstimates.includes(estimate.id)}
                    onClick={() => history.push(`/estimates/${estimate.id}`)}
                  />
                ))}
              </div>
            )}
          </div>
        )}        {/* Enhanced Pagination with Glass Morphism */}
      {!isLoading && filteredEstimates.length > 0 && (
        <div className="mt-8 bg-white/70 backdrop-blur-xl rounded-2xl shadow-lg border border-white/20 p-6">
          <div className="flex flex-col lg:flex-row items-center justify-between space-y-4 lg:space-y-0">
            <div className="flex items-center space-x-4">
              <span className="text-sm text-slate-600 font-medium">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredEstimates.length)} of {filteredEstimates.length} estimates
              </span>
                <div className="flex items-center space-x-2">
                <span className="text-sm text-slate-500 font-medium">Show:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value) as PaginationOption)}
                  className="px-3 py-2 rounded-xl border-white/30 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 bg-white/80 backdrop-blur-sm"
                >
                  {paginationOptions.map(option => (
                    <option key={option} value={option}>
                      {option} per page
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 rounded-xl border border-white/30 bg-white/80 backdrop-blur-sm text-sm font-medium text-slate-700 hover:bg-white/90 hover:border-blue-300/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center hover:scale-105"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Previous
              </button>
              
              {/* Page Numbers */}
              <div className="flex items-center space-x-1">
                {(() => {
                  const totalPages = Math.ceil(filteredEstimates.length / itemsPerPage);
                  const pages = [];
                  const startPage = Math.max(1, currentPage - 2);
                  const endPage = Math.min(totalPages, currentPage + 2);
                  
                  for (let i = startPage; i <= endPage; i++) {
                    pages.push(
                      <button
                        key={i}
                        onClick={() => setCurrentPage(i)}                        className={`px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-105 ${
                          i === currentPage
                            ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg'
                            : 'bg-white/80 backdrop-blur-sm text-slate-700 border border-white/30 hover:bg-white/90 hover:border-blue-300/50'
                        }`}
                      >
                        {i}
                      </button>
                    );
                  }
                  
                  return pages;
                })()}
              </div>
                <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredEstimates.length / itemsPerPage)))}
                disabled={currentPage >= Math.ceil(filteredEstimates.length / itemsPerPage)}
                className="px-4 py-2 rounded-xl border border-white/30 bg-white/80 backdrop-blur-sm text-sm font-medium text-slate-700 hover:bg-white/90 hover:border-blue-300/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center hover:scale-105"
              >
                Next
                <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Empty state */}
      {!isLoading && filteredEstimates.length === 0 && (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No estimates found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchTerm || activeStatus !== 'All' || showCompletedJobs
              ? 'Try adjusting your search or filters'
              : 'Get started by creating a new estimate'}
          </p>          <div className="mt-6">
            <Button onClick={() => {
              setError(null);
              setIsModalOpen(true);
            }}>
              + Add Estimate
            </Button>
          </div>        </div>
      )}
      </div>
        {/* Enhanced Add Estimate Modal with Glass Morphism */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gradient-to-br from-slate-900/80 via-blue-900/20 to-slate-900/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-8 w-full max-w-lg transform transition-all duration-300 animate-in fade-in zoom-in-95">
            {/* Modal Header with Enhanced Design */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
                    Add New Estimate
                  </h2>
                  <p className="text-slate-500 text-sm mt-1">Create a detailed estimate for your client</p>
                </div>
              </div>
              <button 
                className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center justify-center transition-all duration-200 hover:scale-105 group"
                onClick={() => setIsModalOpen(false)}
              >
                <svg className="w-5 h-5 text-slate-500 group-hover:text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
              {/* Enhanced Error Display */}
            {error && (
              <div className="mb-6 p-4 bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 rounded-2xl">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-red-800 font-medium text-sm">Error</p>
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                </div>
              </div>
            )}
            
            {/* Enhanced Form with Modern Styling */}
            <form onSubmit={handleSubmit} className="space-y-6">              {/* Title Field */}
              <div className="relative">
                <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center">
                  <svg className="w-4 h-4 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v9a2 2 0 01-2 2h-3l-4 4z" />
                  </svg>
                  Estimate Title *
                </label>
                <Input
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g., Kitchen Renovation Estimate"
                  className="w-full px-4 py-3 rounded-xl border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 bg-white/80 backdrop-blur-sm transition-all duration-200"
                />
              </div>
              
              {/* Description Field */}
              <div className="relative">
                <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center">
                  <svg className="w-4 h-4 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                  </svg>
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Provide detailed description of the work to be done..."
                  className="w-full px-4 py-3 rounded-xl border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 bg-white/80 backdrop-blur-sm transition-all duration-200 resize-none"
                  rows={3}
                />
              </div>              {/* Client Selection Field */}
              <div className="relative">
                <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center">
                  <svg className="w-4 h-4 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Client *
                </label>
                <select
                  name="clientId"
                  value={formData.clientId || ''}
                  onChange={handleInputChange}
                  required
                  className={`w-full px-4 py-3 rounded-xl border transition-all duration-200 bg-white/80 backdrop-blur-sm focus:ring-2 focus:ring-blue-100 ${
                    error && (!formData.clientId || formData.clientId === 0) 
                      ? 'border-red-300 bg-red-50/80 focus:border-red-400 focus:ring-red-100' 
                      : 'border-slate-200 focus:border-blue-400'
                  }`}
                >
                  <option value="">Choose a client...</option>
                  {clients.map(client => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
                {error && (!formData.clientId || formData.clientId === 0) && (
                  <div className="mt-2 flex items-center space-x-2">
                    <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-red-600 font-medium">Please select a client</p>
                  </div>
                )}
              </div>
              
              {/* Amount and Status Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Total Amount Field */}
                <div className="relative">
                  <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center">
                    <svg className="w-4 h-4 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                    </svg>
                    Total Amount *
                  </label>
                  <Input
                    type="number"
                    name="total"
                    value={formData.total === 0 ? '' : formData.total}
                    onChange={handleInputChange}
                    required
                    placeholder="0.00"
                    className="w-full px-4 py-3 rounded-xl border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 bg-white/80 backdrop-blur-sm transition-all duration-200"
                    min="0"
                    step="0.01"
                  />
                  <p className="mt-2 text-xs text-slate-500 flex items-center">
                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    A line item will be created automatically
                  </p>
                </div>
                
                {/* Status Field */}
                <div className="relative">
                  <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center">
                    <svg className="w-4 h-4 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Status
                  </label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 rounded-xl border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 bg-white/80 backdrop-blur-sm transition-all duration-200"
                  >
                    {Object.values(EstimateStatus).map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              
              {/* Enhanced Action Buttons */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-slate-100">
                <Button 
                  variant="secondary" 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium transition-all duration-200 hover:scale-105"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white rounded-xl font-medium transition-all duration-200 hover:scale-105 shadow-lg hover:shadow-xl"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Create Estimate
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
        {/* Enhanced Change Status Modal */}
      {isChangeStatusModalOpen && (
        <div className="fixed inset-0 bg-gradient-to-br from-slate-900/80 via-blue-900/20 to-slate-900/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-8 w-full max-w-md transform transition-all duration-300 animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
                    Change Status
                  </h2>
                  <p className="text-slate-500 text-sm mt-1">Update estimate status</p>
                </div>
              </div>
              <button 
                className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center justify-center transition-all duration-200 hover:scale-105 group"
                onClick={() => setIsChangeStatusModalOpen(false)}
              >
                <svg className="w-5 h-5 text-slate-500 group-hover:text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {/* Selection Info */}
            <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <p className="text-blue-800 font-medium">
                  Updating {selectedEstimates.length} estimate{selectedEstimates.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            
            {/* Status Selection */}
            <div className="mb-8">
              <label className="block text-sm font-semibold text-slate-700 mb-4 flex items-center">
                <svg className="w-4 h-4 mr-2 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                New Status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as EstimateStatus)}
                className="w-full px-4 py-3 rounded-xl border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 bg-white/80 backdrop-blur-sm transition-all duration-200"
              >
                {Object.values(EstimateStatus).map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            
            {/* Action Buttons */}
            <div className="flex justify-end space-x-4">
              <Button 
                variant="secondary" 
                onClick={() => setIsChangeStatusModalOpen(false)}
                className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium transition-all duration-200 hover:scale-105"
              >
                Cancel
              </Button>
              <Button 
                onClick={bulkChangeStatus}
                className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white rounded-xl font-medium transition-all duration-200 hover:scale-105 shadow-lg hover:shadow-xl"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Update Status
              </Button>
            </div>
          </div>
        </div>
      )}
        {/* Enhanced Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-gradient-to-br from-slate-900/80 via-red-900/20 to-slate-900/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 p-8 w-full max-w-md transform transition-all duration-300 animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
                    Delete Estimates
                  </h2>
                  <p className="text-slate-500 text-sm mt-1">This action cannot be undone</p>
                </div>
              </div>
              <button 
                className="w-10 h-10 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center justify-center transition-all duration-200 hover:scale-105 group"
                onClick={() => setIsDeleteModalOpen(false)}
              >
                <svg className="w-5 h-5 text-slate-500 group-hover:text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {/* Warning Message */}
            <div className="mb-8">
              <div className="p-4 bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 rounded-2xl">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="text-red-800 font-semibold text-sm">Permanent Action</h4>
                    <p className="text-red-700 text-sm mt-1">
                      You are about to delete <span className="font-semibold">{selectedEstimates.length}</span> estimate{selectedEstimates.length !== 1 ? 's' : ''}. 
                      This will permanently remove all estimate data and cannot be undone.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex justify-end space-x-4">
              <Button 
                variant="secondary" 
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium transition-all duration-200 hover:scale-105"
              >
                Cancel
              </Button>
              <Button 
                variant="danger"
                onClick={bulkDeleteEstimates}
                className="px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl font-medium transition-all duration-200 hover:scale-105 shadow-lg hover:shadow-xl"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete Forever
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EstimatesPage;