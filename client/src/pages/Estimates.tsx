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

// Status color mappings for UI badges
const statusColors = {
  [EstimateStatus.Unsent]: 'bg-gray-100 text-gray-800',
  [EstimateStatus.Pending]: 'bg-orange-100 text-orange-800',
  [EstimateStatus.Approved]: 'bg-green-100 text-green-800',
  [EstimateStatus.Declined]: 'bg-red-100 text-red-800',
  [EstimateStatus.Won]: 'bg-teal-100 text-teal-800',
  [EstimateStatus.Archived]: 'bg-gray-300 text-gray-600',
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
  const [isChangeStatusModalOpen, setIsChangeStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<EstimateStatus>(EstimateStatus.Unsent);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [showCompletedJobs, setShowCompletedJobs] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);  const [formData, setFormData] = useState<EstimateFormData>({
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
          <div>
            {job ? (
              <Link 
                to={`/jobs/${job.id}`} 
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
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <h1 className="text-2xl font-bold mb-4 md:mb-0">Estimates</h1>
        <div className="flex space-x-2">
          {selectedEstimates.length > 0 && (
            <div className="relative" ref={actionsDropdownRef}>
              <Button 
                variant="secondary"
                onClick={() => setIsActionsOpen(!isActionsOpen)}
              >
                Actions ({selectedEstimates.length})
              </Button>
              
              {isActionsOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 py-1 border border-gray-200">
                  <button
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => {
                      setIsChangeStatusModalOpen(true);
                      setIsActionsOpen(false);
                    }}
                  >
                    Change Status
                  </button>
                  <button
                    className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    onClick={() => {
                      setIsDeleteModalOpen(true);
                      setIsActionsOpen(false);
                    }}
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          )}
            <Button 
            variant="secondary"
            onClick={exportToCSV}
          >
            Export CSV
          </Button>
          
          <Button onClick={() => {
            setError(null);
            setIsModalOpen(true);
          }}>
            + Add Estimate
          </Button>
        </div>
      </div>
      
      {/* Status summary section */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-2 mb-6 sticky top-0 bg-gray-100 pt-4 pb-4 -mt-6 px-6 -mx-6 z-10">
        <div 
          className={`py-2 px-3 rounded-md border cursor-pointer ${
            activeStatus === 'All' 
            ? 'bg-blue-50 border-blue-200 font-medium' 
            : 'bg-white border-gray-200 hover:bg-gray-50'
          }`}
          onClick={() => handleStatusChange('All')}
        >
          <div className="text-sm font-medium">All</div>
          <div className="text-sm">{estimates.length} Estimates</div>
          <div className="text-sm font-medium mt-1">
            {formatCurrency(estimates.reduce((sum, est) => sum + est.total, 0))}
          </div>
        </div>
        
        {Object.values(EstimateStatus).map(status => (
          <div 
            key={status}
            className={`py-2 px-3 rounded-md border cursor-pointer ${
              activeStatus === status 
              ? 'bg-blue-50 border-blue-200 font-medium' 
              : 'bg-white border-gray-200 hover:bg-gray-50'
            }`}
            onClick={() => handleStatusChange(status)}
          >
            <div className="text-sm font-medium">{status}</div>
            <div className="text-sm">
              {statusCounts[status] || 0} Estimates
            </div>
            <div className="text-sm font-medium mt-1">
              {formatCurrency(statusWorth[status] || 0)}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}
      
      {/* Search and filters */}
      <div className="mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-grow">
          <Input
            placeholder="Search estimates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            className="form-select rounded-md border-gray-300 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            value={activeStatus}
            onChange={(e) => handleStatusChange(e.target.value as EstimateStatus | 'All')}
          >
            <option value="All">All Statuses</option>
            {Object.values(EstimateStatus).map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="showCompletedJobs"
              checked={showCompletedJobs}
              onChange={() => setShowCompletedJobs(!showCompletedJobs)}
              className="form-checkbox h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            />
            <label htmlFor="showCompletedJobs" className="ml-2 text-sm text-gray-700">
              Show estimates after job done
            </label>
          </div>
        </div>
      </div>
      
      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <Table
          columns={columns}
          data={getCurrentEstimates()}
          isLoading={isLoading}          onRowClick={(estimate) => {
            // Navigate to estimate details
            history.push(`/estimates/${estimate.id}`);
          }}
        />
      </div>
      
      {/* Pagination */}
      {!isLoading && filteredEstimates.length > 0 && (
        <div className="mt-4 flex flex-col md:flex-row items-center justify-between">
          <div className="mb-4 md:mb-0">
            <span className="text-sm text-gray-700">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredEstimates.length)} of {filteredEstimates.length} estimates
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
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredEstimates.length / itemsPerPage)))}
                disabled={currentPage >= Math.ceil(filteredEstimates.length / itemsPerPage)}
                className="px-3 py-1 rounded-r-md border border-gray-300 border-l-0 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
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
          </div>
        </div>
      )}
      
      {/* Add Estimate Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Add New Estimate</h2>
              <button 
                className="text-gray-500 hover:text-gray-700"
                onClick={() => setIsModalOpen(false)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>            </div>
            
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
                <div className="flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {error}
                </div>
              </div>
            )}
            
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title*
                </label>
                <Input
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter estimate title"
                  className="w-full"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Enter description"
                  className="w-full form-textarea rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                />
              </div>              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Client*
                </label>
                <select
                  name="clientId"
                  value={formData.clientId || ''}
                  onChange={handleInputChange}
                  required
                  className={`w-full form-select rounded-md py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                    error && (!formData.clientId || formData.clientId === 0) 
                      ? 'border-red-300 bg-red-50' 
                      : 'border-gray-300'
                  }`}
                >
                  <option value="">Select a client</option>
                  {clients.map(client => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
                {error && (!formData.clientId || formData.clientId === 0) && (
                  <p className="mt-1 text-sm text-red-600">A client must be selected</p>
                )}
              </div>
                <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Total Amount*
                </label>
                <Input
                  type="number"
                  name="total"
                  value={formData.total === 0 ? '' : formData.total}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter amount"
                  className="w-full"
                  min="0"
                  step="0.01"
                />
                <p className="mt-1 text-xs text-gray-500">
                  A line item will be created automatically with this amount.
                </p>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  className="w-full form-select rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  {Object.values(EstimateStatus).map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              
              <div className="flex justify-end space-x-3">
                <Button 
                  variant="secondary" 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  Save Estimate
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Change Status Modal */}
      {isChangeStatusModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Change Estimate Status</h2>
              <button 
                className="text-gray-500 hover:text-gray-700"
                onClick={() => setIsChangeStatusModalOpen(false)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <p className="mb-4">
              Change status for {selectedEstimates.length} selected estimate{selectedEstimates.length !== 1 ? 's' : ''}
            </p>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New Status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as EstimateStatus)}
                className="w-full form-select rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                {Object.values(EstimateStatus).map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            
            <div className="flex justify-end space-x-3">
              <Button 
                variant="secondary" 
                onClick={() => setIsChangeStatusModalOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={bulkChangeStatus}>
                Update Status
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Delete Estimates</h2>
              <button 
                className="text-gray-500 hover:text-gray-700"
                onClick={() => setIsDeleteModalOpen(false)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-700">
                Are you sure you want to delete {selectedEstimates.length} selected estimate{selectedEstimates.length !== 1 ? 's' : ''}? This action cannot be undone.
              </p>
            </div>
            
            <div className="flex justify-end space-x-3">
              <Button 
                variant="secondary" 
                onClick={() => setIsDeleteModalOpen(false)}
              >
                Cancel
              </Button>
              <Button 
                variant="danger"
                onClick={bulkDeleteEstimates}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EstimatesPage;
