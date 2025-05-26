import React, { useState, useEffect, useRef } from 'react';
import { useHistory } from 'react-router-dom';
import { api } from '../utils/apiConfig';
import { Table } from '../components/Table';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { APIError } from '../utils/apiTypes';
import { ConvertToJobModal } from '../components/ConvertToJobModal';
import { toastService } from '../utils/toast';
import { Lead, Job, User, Client } from '../types';

enum LeadStatus {
  New = 'New',
  Contacted = 'Contacted',
  Qualified = 'Qualified',
  Proposal = 'Proposal',
  Negotiation = 'Negotiation',
  Converted = 'Converted',
  Lost = 'Lost'
}

enum LeadSource {
  Website = 'Website',
  Referral = 'Referral',
  Advertisement = 'Advertisement',
  Social = 'Social',
  Email = 'Email',
  Phone = 'Phone',
  Other = 'Other'
}

interface Invoice {
  id: number;
  total: number;
  balance: number;
}

// Form data for creating/editing leads
interface LeadFormData {
  name: string;
  email: string;
  phone: string;
  status: LeadStatus;
  source: LeadSource;
  notes: string;
}

// Status color mappings for UI badges
const statusColors = {
  [LeadStatus.New]: 'bg-gray-100 text-gray-800',
  [LeadStatus.Contacted]: 'bg-blue-100 text-blue-800',
  [LeadStatus.Qualified]: 'bg-purple-100 text-purple-800',
  [LeadStatus.Proposal]: 'bg-yellow-100 text-yellow-800',
  [LeadStatus.Negotiation]: 'bg-orange-100 text-orange-800',
  [LeadStatus.Converted]: 'bg-emerald-100 text-emerald-800',
  [LeadStatus.Lost]: 'bg-red-100 text-red-800',
};

// Format date to readable format (Fri May 09, 2025 04:24 am)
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

// Format lead ID as "2400-1" style
const formatLeadId = (id: number): string => {
  const prefix = Math.floor(id / 100) * 100;
  return `${prefix}-${id % 100}`;
};

// Format currency for display
const formatCurrency = (amount: number | undefined): string => {
  if (amount === undefined) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

// Pagination options
type PaginationOption = 10 | 25 | 50;
const paginationOptions: PaginationOption[] = [10, 25, 50];

const LeadsPage: React.FC = () => {
  const history = useHistory();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filteredLeads, setFilteredLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeStatus, setActiveStatus] = useState<LeadStatus | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<PaginationOption>(10);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLeads, setSelectedLeads] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [isActionsOpen, setIsActionsOpen] = useState(false);  const [formData, setFormData] = useState<LeadFormData>({
    name: '',
    email: '',
    phone: '',
    status: LeadStatus.New,
    source: LeadSource.Other,
    notes: ''
  });
  const [isChangeStatusModalOpen, setIsChangeStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<LeadStatus>(LeadStatus.New);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  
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

  // Fetch leads on component mount
  useEffect(() => {
    fetchLeads();
  }, []);

  // Apply filters when leads, activeStatus, or searchTerm changes
  useEffect(() => {
    if (Array.isArray(leads)) {
      applyFilters();
    }
  }, [leads, activeStatus, searchTerm]);

  // Reset selected leads when filtered leads change
  useEffect(() => {
    setSelectedLeads([]);
    setSelectAll(false);
  }, [filteredLeads]);

  // Fetch leads from API
  const fetchLeads = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await api.get('/leads');
      // Handle both direct data and nested data formats
      const leadData = Array.isArray(response.data) ? response.data : (response.data.data || []);
      setLeads(leadData);
      setFilteredLeads(leadData);
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to load leads');
      console.error('Error fetching leads:', err);
      setLeads([]);
      setFilteredLeads([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Apply filters to leads
  const applyFilters = () => {
    if (!Array.isArray(leads)) {
      setFilteredLeads([]);
      return;
    }
    
    let result = [...leads];
    
    // Filter by status
    if (activeStatus !== 'All') {
      result = result.filter(lead => lead.status === activeStatus);
    }
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(lead => 
        lead.name.toLowerCase().includes(term) ||
        (lead.email || '').toLowerCase().includes(term) ||
        (lead.phone || '').toLowerCase().includes(term) ||
        (lead.client?.name || '').toLowerCase().includes(term)
      );
    }
    
    setFilteredLeads(result);
    setCurrentPage(1); // Reset to first page when filters change
  };

  // Handle status tab change
  const handleStatusChange = (status: LeadStatus | 'All') => {
    setActiveStatus(status);
  };

  // Get current page of leads
  const getCurrentLeads = (): Lead[] => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return filteredLeads.slice(indexOfFirstItem, indexOfLastItem);
  };

  // Calculate status summary statistics
  const getStatusSummary = () => {
    const summary = Object.values(LeadStatus).map(status => {
      const leadsInStatus = leads.filter(lead => lead.status === status);
      const totalAmount = leadsInStatus.reduce((sum, lead) => {
        const amount = lead.amount || 0;
        return sum + amount;
      }, 0);
      
      return {
        status,
        count: leadsInStatus.length,
        amount: totalAmount
      };
    });
    
    return summary;
  };

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle form submission for creating a new lead
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await api.post('/leads', formData);
      fetchLeads(); // Refresh lead list
      setIsModalOpen(false); // Close modal
      // Reset form
      setFormData({
        name: '',
        email: '',
        phone: '',
        status: LeadStatus.New,
        source: LeadSource.Other,
        notes: ''
      });
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to create lead');
      console.error('Error creating lead:', err);
    }
  };

  // Toggle lead selection
  const toggleLeadSelection = (leadId: number) => {
    setSelectedLeads(prev => {
      if (prev.includes(leadId)) {
        return prev.filter(id => id !== leadId);
      } else {
        return [...prev, leadId];
      }
    });
  };

  // Toggle select all leads on current page
  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedLeads([]);
    } else {
      const currentLeadIds = getCurrentLeads().map(lead => lead.id);
      setSelectedLeads(currentLeadIds);
    }
    setSelectAll(!selectAll);
  };

  // Bulk change status of selected leads
  const bulkChangeStatus = async () => {
    try {
      await Promise.all(
        selectedLeads.map(leadId => 
          api.patch(`/leads/${leadId}`, { status: newStatus })
        )
      );
      fetchLeads(); // Refresh lead list
      setIsChangeStatusModalOpen(false);
      setSelectedLeads([]);
      setSelectAll(false);
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to update leads');
      console.error('Error updating leads:', err);
    }
  };

  // Bulk delete selected leads
  const bulkDeleteLeads = async () => {
    try {
      await Promise.all(
        selectedLeads.map(leadId => 
          api.delete(`/leads/${leadId}`)
        )
      );
      fetchLeads(); // Refresh lead list
      setIsDeleteModalOpen(false);
      setSelectedLeads([]);
      setSelectAll(false);
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to delete leads');
      console.error('Error deleting leads:', err);
    }
  };

  // Export leads to CSV
  const exportToCSV = () => {
    // Define CSV headers
    const headers = [
      'Lead ID',
      'Name',
      'Email',
      'Phone',
      'Status',
      'Source',
      'Created At',
      'Updated At',
      'Amount'
    ];
    
    // Create CSV content
    let csvContent = headers.join(',') + '\n';
    
    filteredLeads.forEach(lead => {
      const row = [
        formatLeadId(lead.id),
        `"${lead.name}"`, // Wrap in quotes to handle commas
        `"${lead.email || ''}"`,
        lead.phone || '',
        lead.status,
        lead.source,
        formatDate(lead.createdAt),
        formatDate(lead.updatedAt),
        lead.amount ? lead.amount.toString() : '0'
      ];
      csvContent += row.join(',') + '\n';
    });
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `leads_export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Count how many leads are in each status
  const statusCounts = Object.values(LeadStatus).reduce((acc, status) => {
    acc[status] = leads.filter(lead => lead.status === status).length;
    return acc;
  }, {} as Record<string, number>);
  
  // Calculate total worth per status
  const statusWorth = Object.values(LeadStatus).reduce((acc, status) => {
    acc[status] = leads
      .filter(lead => lead.status === status)
      .reduce((sum, lead) => sum + (lead.amount || 0), 0);
    return acc;
  }, {} as Record<string, number>);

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
          <span className="ml-2">Lead ID</span>
        </div>
      ),
      accessor: (lead: Lead) => (
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={selectedLeads.includes(lead.id)}
            onChange={() => toggleLeadSelection(lead.id)}
            className="form-checkbox h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
          />
          <span className="ml-2 font-medium">{formatLeadId(lead.id)}</span>
        </div>
      )
    },
    { 
      header: 'Client', 
      accessor: (lead: Lead) => (
        <div>
          <div className="font-medium">{lead.name}</div>
          {lead.email && (
            <div className="text-sm text-gray-500">{lead.email}</div>
          )}
          {lead.phone && (
            <div className="text-sm text-gray-500">{lead.phone}</div>
          )}
        </div>
      )
    },
    { 
      header: 'Created', 
      accessor: (lead: Lead) => (
        <div>          <div>{formatDate(lead.createdAt)}</div>
          {lead.status === LeadStatus.Converted && (
            <div className="text-sm text-green-600">
              Updated: {formatDate(lead.updatedAt)}
            </div>
          )}
        </div>
      )
    },
    { 
      header: 'Amount', 
      accessor: (lead: Lead) => (
        <div className="font-medium">{formatCurrency(lead.amount)}</div>
      )
    },
    { 
      header: 'Status', 
      accessor: (lead: Lead) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[lead.status]}`}>
          {lead.status}
        </span>
      )
    },
    { 
      header: 'Source', 
      accessor: (lead: Lead) => (
        <div>
          {lead.source}
          {lead.jobs && lead.jobs.length > 0 && (
            <div className="text-sm text-gray-600">
              Job - {lead.jobs[0].id}
            </div>
          )}
        </div>
      )
    },    { 
      header: 'Actions', 
      accessor: (lead: Lead) => (
        <div className="flex space-x-2 justify-end">
          <Button 
            variant="secondary" 
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              // View lead details (to be implemented)
              console.log('View lead:', lead.id);
            }}
          >
            View
          </Button>
          <Button 
            variant="primary" 
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              // Edit lead (to be implemented)
              console.log('Edit lead:', lead.id);
            }}
          >
            Edit
          </Button>
          <Button
            variant="success"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedLead(lead);
              setShowConvertModal(true);
            }}
          >
            Convert to Job
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <h1 className="text-2xl font-bold mb-4 md:mb-0">Leads</h1>
        <div className="flex space-x-2">
          {selectedLeads.length > 0 && (
            <div className="relative" ref={actionsDropdownRef}>
              <Button 
                variant="secondary"
                onClick={() => setIsActionsOpen(!isActionsOpen)}
              >
                Actions ({selectedLeads.length})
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
          
          <Button onClick={() => setIsModalOpen(true)}>
            + Add Lead
          </Button>
        </div>
      </div>
      
      {/* Status summary section */}
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-7 gap-2 mb-6">
        <div 
          className={`py-2 px-3 rounded-md border cursor-pointer ${
            activeStatus === 'All' 
            ? 'bg-blue-50 border-blue-200 font-medium' 
            : 'bg-white border-gray-200 hover:bg-gray-50'
          }`}
          onClick={() => handleStatusChange('All')}
        >
          <div className="text-sm font-medium">All</div>
          <div className="text-sm">{leads.length} Leads</div>
        </div>
        
        {Object.values(LeadStatus).map(status => (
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
              {statusCounts[status] || 0} Worth {formatCurrency(statusWorth[status] || 0)}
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
            placeholder="Search leads..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
          />
        </div>
        
        <div className="flex items-center">
          <select
            className="form-select rounded-md border-gray-300 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 mr-3"
            value={activeStatus}
            onChange={(e) => handleStatusChange(e.target.value as LeadStatus | 'All')}
          >
            <option value="All">All Statuses</option>
            {Object.values(LeadStatus).map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>
      
      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <Table
          columns={columns}
          data={getCurrentLeads()}
          isLoading={isLoading}
          onRowClick={(lead) => {
            // Handle row click - could navigate to lead details
            console.log('Lead clicked:', lead.id);
          }}
        />
      </div>
      
      {/* Pagination */}
      {!isLoading && filteredLeads.length > 0 && (
        <div className="mt-4 flex flex-col md:flex-row items-center justify-between">
          <div className="mb-4 md:mb-0">
            <span className="text-sm text-gray-700">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredLeads.length)} of {filteredLeads.length} leads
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
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredLeads.length / itemsPerPage)))}
                disabled={currentPage >= Math.ceil(filteredLeads.length / itemsPerPage)}
                className="px-3 py-1 rounded-r-md border border-gray-300 border-l-0 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Empty state */}
      {!isLoading && filteredLeads.length === 0 && (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No leads found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchTerm || activeStatus !== 'All'
              ? 'Try adjusting your search or filters'
              : 'Get started by creating a new lead'}
          </p>
          <div className="mt-6">
            <Button onClick={() => setIsModalOpen(true)}>
              + Add Lead
            </Button>
          </div>
        </div>
      )}
      
      {/* Add Lead Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Add New Lead</h2>
              <button 
                className="text-gray-500 hover:text-gray-700"
                onClick={() => setIsModalOpen(false)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name*
                </label>
                <Input
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter lead name"
                  className="w-full"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <Input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter email address"
                  className="w-full"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone
                </label>
                <Input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="Enter phone number"
                  className="w-full"
                />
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
                  {Object.values(LeadStatus).map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Source
                </label>
                <select
                  name="source"
                  value={formData.source}
                  onChange={handleInputChange}
                  className="w-full form-select rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  {Object.values(LeadSource).map(source => (
                    <option key={source} value={source}>{source}</option>
                  ))}
                </select>
              </div>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Enter any additional notes"
                  className="w-full form-textarea rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                />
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
                  Save Lead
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
              <h2 className="text-xl font-bold">Change Lead Status</h2>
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
              Change status for {selectedLeads.length} selected lead{selectedLeads.length !== 1 ? 's' : ''}
            </p>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                New Status
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as LeadStatus)}
                className="w-full form-select rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                {Object.values(LeadStatus).map(status => (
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
              <h2 className="text-xl font-bold">Delete Leads</h2>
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
                Are you sure you want to delete {selectedLeads.length} selected lead{selectedLeads.length !== 1 ? 's' : ''}? This action cannot be undone.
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
                onClick={bulkDeleteLeads}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {/* Convert Lead Modal */}
      {showConvertModal && selectedLead && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Convert Lead</h2>
              <button 
                className="text-gray-500 hover:text-gray-700"
                onClick={() => setShowConvertModal(false)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <p className="mb-4">
              Are you sure you want to convert this lead to a client? This action cannot be undone.
            </p>
            
            <div className="flex justify-end space-x-3">
              <Button 
                variant="secondary" 
                onClick={() => setShowConvertModal(false)}
              >
                Cancel
              </Button>
              <Button 
                onClick={async () => {
                  try {
                    await api.post(`/leads/${selectedLead.id}/convert`);
                    fetchLeads();
                    setShowConvertModal(false);
                    toastService.success('Lead converted to client successfully');
                  } catch (err) {
                    const apiError = err as APIError;
                    setError(apiError.message || 'Failed to convert lead');
                    console.error('Error converting lead:', err);
                  }
                }}
              >
                Convert to Client
              </Button>
            </div>
          </div>
        </div>
      )}
      
      {/* Convert To Job Modal - New Component */}
      {showConvertModal && selectedLead && (
        <ConvertToJobModal
          isOpen={showConvertModal}
          onClose={() => setShowConvertModal(false)}          lead={selectedLead}
          onConvert={async (jobData: { title: string; description?: string; assignedToId?: number }) => {
            try {
              const response = await api.post(`/leads/${selectedLead.id}/convert-to-job`, jobData);
              const { job } = response.data;
              fetchLeads();
              setShowConvertModal(false);
              toastService.success('Lead successfully converted to job');
              history.push(`/jobs/${job.id}`);
            } catch (err) {
              const apiError = err as APIError;
              setError(apiError.message || 'Failed to convert lead to job');
              console.error('Error converting lead to job:', err);
            }
          }}
        />
      )}
    </div>
  );
};

export default LeadsPage;
