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
import { PlusIcon, XIcon, TagIcon } from '@heroicons/react/solid';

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
  if (!dateString) return 'N/A';
  
  const date = new Date(dateString);
  
  // Check if the date is valid
  if (isNaN(date.getTime())) {
    return 'Invalid Date';
  }
  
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="p-6">
        {/* Header Section with Modern Styling */}
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-indigo-600/10 rounded-3xl backdrop-blur-sm"></div>
          <div className="relative bg-white/70 backdrop-blur-md rounded-3xl border border-white/50 shadow-xl p-8">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center">
              <div className="mb-6 lg:mb-0">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
                  Leads Management
                </h1>
                <p className="text-gray-600 text-lg">
                  Track and manage your sales pipeline with {leads.length} total leads
                </p>
              </div>
              
              <div className="flex flex-wrap gap-3">
                {selectedLeads.length > 0 && (
                  <div className="relative" ref={actionsDropdownRef}>
                    <Button 
                      variant="secondary"
                      onClick={() => setIsActionsOpen(!isActionsOpen)}
                      className="bg-gradient-to-r from-orange-500 to-red-500 text-white border-0 shadow-lg hover:from-orange-600 hover:to-red-600 transform hover:scale-105 transition-all duration-200"
                    >
                      <span className="flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                        </svg>
                        Actions ({selectedLeads.length})
                      </span>
                    </Button>
                    
                    {isActionsOpen && (
                      <div className="absolute right-0 mt-2 w-56 bg-white/95 backdrop-blur-md rounded-xl shadow-2xl z-10 py-2 border border-white/50 overflow-hidden">
                        <button
                          className="flex items-center w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200"
                          onClick={() => {
                            setIsChangeStatusModalOpen(true);
                            setIsActionsOpen(false);
                          }}
                        >
                          <svg className="w-4 h-4 mr-3 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Change Status
                        </button>
                        <button
                          className="flex items-center w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-gradient-to-r hover:from-red-50 hover:to-pink-50 transition-all duration-200"
                          onClick={() => {
                            setIsDeleteModalOpen(true);
                            setIsActionsOpen(false);
                          }}
                        >
                          <svg className="w-4 h-4 mr-3 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-0 shadow-lg hover:from-emerald-600 hover:to-teal-600 transform hover:scale-105 transition-all duration-200"
                >
                  <span className="flex items-center">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export CSV
                  </span>
                </Button>
                
                <Button 
                  onClick={() => setIsModalOpen(true)}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 border-0 shadow-lg hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200"
                >
                  <span className="flex items-center">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Add Lead
                  </span>
                </Button>
              </div>
            </div>
          </div>
        </div>
          {/* Enhanced Status Summary Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4 mb-8">
          <div 
            className={`group relative overflow-hidden rounded-2xl cursor-pointer transition-all duration-300 transform hover:scale-105 ${
              activeStatus === 'All' 
              ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-xl shadow-blue-500/25' 
              : 'bg-white/70 backdrop-blur-md border border-white/50 hover:bg-white/90 shadow-lg hover:shadow-xl'
            }`}
            onClick={() => handleStatusChange('All')}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-indigo-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative p-6">
              <div className="flex items-center justify-between mb-3">
                <span className={`text-sm font-semibold ${activeStatus === 'All' ? 'text-white' : 'text-gray-700'}`}>
                  All Leads
                </span>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  activeStatus === 'All' ? 'bg-white/20' : 'bg-blue-100'
                }`}>
                  <svg className={`w-4 h-4 ${activeStatus === 'All' ? 'text-white' : 'text-blue-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
              </div>
              <div className={`text-2xl font-bold mb-1 ${activeStatus === 'All' ? 'text-white' : 'text-gray-900'}`}>
                {leads.length}
              </div>
              <div className={`text-sm ${activeStatus === 'All' ? 'text-blue-100' : 'text-gray-500'}`}>
                Total Worth {formatCurrency(leads.reduce((sum, lead) => sum + (lead.amount || 0), 0))}
              </div>
            </div>
          </div>
          
          {Object.values(LeadStatus).map((status, index) => {
            const gradients = [
              'from-gray-500 to-slate-600',    // New
              'from-blue-500 to-cyan-600',     // Contacted
              'from-purple-500 to-violet-600', // Qualified
              'from-yellow-500 to-orange-500', // Proposal
              'from-orange-500 to-red-500',    // Negotiation
              'from-emerald-500 to-teal-600',  // Converted
              'from-red-500 to-pink-600',      // Lost
            ];
            
            const iconPaths = [
              "M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4", // New
              "M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z", // Contacted
              "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z", // Qualified
              "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z", // Proposal
              "M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z", // Negotiation
              "M5 13l4 4L19 7", // Converted
              "M6 18L18 6M6 6l12 12", // Lost
            ];
            
            return (
              <div 
                key={status}
                className={`group relative overflow-hidden rounded-2xl cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                  activeStatus === status 
                  ? `bg-gradient-to-br ${gradients[index]} text-white shadow-xl shadow-${status.toLowerCase()}/25` 
                  : 'bg-white/70 backdrop-blur-md border border-white/50 hover:bg-white/90 shadow-lg hover:shadow-xl'
                }`}
                onClick={() => handleStatusChange(status)}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${gradients[index]}/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>
                <div className="relative p-6">
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-sm font-semibold ${activeStatus === status ? 'text-white' : 'text-gray-700'}`}>
                      {status}
                    </span>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      activeStatus === status ? 'bg-white/20' : `bg-gradient-to-br ${gradients[index]} bg-opacity-10`
                    }`}>
                      <svg className={`w-4 h-4 ${activeStatus === status ? 'text-white' : 'text-gray-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={iconPaths[index]} />
                      </svg>
                    </div>
                  </div>
                  <div className={`text-2xl font-bold mb-1 ${activeStatus === status ? 'text-white' : 'text-gray-900'}`}>
                    {statusCounts[status] || 0}
                  </div>
                  <div className={`text-sm ${activeStatus === status ? 'text-gray-100' : 'text-gray-500'}`}>
                    Worth {formatCurrency(statusWorth[status] || 0)}
                  </div>
                </div>
              </div>
            );
          })}        </div>

        {/* Enhanced Error Display */}
        {error && (
          <div className="mb-6">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 shadow-lg">
              <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 to-pink-500/10"></div>
              <div className="relative p-6 flex items-center">
                <div className="flex-shrink-0 mr-4">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-red-500 to-pink-500 flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5C3.312 18.167 4.308 20 5.848 20z" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-semibold text-red-800 mb-1">Error</h4>
                  <p className="text-red-700">{error}</p>
                </div>
                <button 
                  onClick={() => setError(null)}
                  className="flex-shrink-0 ml-4 p-2 rounded-full hover:bg-red-100 transition-colors duration-200"
                >
                  <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* Enhanced Search and Filters */}
        <div className="mb-8">
          <div className="relative bg-white/70 backdrop-blur-md rounded-2xl border border-white/50 shadow-xl p-6">
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 to-purple-500/5 rounded-2xl"></div>
            <div className="relative">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <svg className="w-5 h-5 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Search & Filter Leads
              </h3>
              
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-grow relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <Input
                    type="text"
                    placeholder="Search by name, email, phone, or client..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 shadow-sm hover:shadow-md"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    >
                      <svg className="w-4 h-4 text-gray-400 hover:text-gray-600 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
                
                <div className="flex gap-4">
                  <div className="relative">
                    <select
                      value={activeStatus}
                      onChange={(e) => handleStatusChange(e.target.value as LeadStatus | 'All')}
                      className="pl-4 pr-10 py-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 shadow-sm hover:shadow-md appearance-none cursor-pointer"
                    >
                      <option value="All">All Statuses</option>
                      {Object.values(LeadStatus).map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                  
                  <div className="relative">
                    <select
                      value={itemsPerPage}
                      onChange={(e) => {
                        setItemsPerPage(Number(e.target.value) as PaginationOption);
                        setCurrentPage(1);
                      }}
                      className="pl-4 pr-10 py-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 shadow-sm hover:shadow-md appearance-none cursor-pointer"
                    >
                      {paginationOptions.map(option => (
                        <option key={option} value={option}>
                          {option} per page
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Search Results Info */}
              {(searchTerm || activeStatus !== 'All') && (
                <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-700">
                    <span className="font-semibold">{filteredLeads.length}</span> leads found
                    {searchTerm && <span> matching "{searchTerm}"</span>}
                    {activeStatus !== 'All' && <span> with status "{activeStatus}"</span>}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      
      {/* Enhanced Table Container */}
      {filteredLeads.length > 0 && (
        <div className="relative bg-white/80 backdrop-blur-md rounded-2xl border border-white/50 shadow-xl overflow-hidden mb-8">
          <div className="absolute inset-0 bg-gradient-to-r from-gray-50/50 to-slate-50/50"></div>
          <div className="relative">
            {/* Table Header */}
            <div className="px-6 py-4 border-b border-gray-200/50 bg-gradient-to-r from-slate-50/80 to-gray-50/80">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center">
                <svg className="w-5 h-5 mr-2 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2v2M7 7h10" />
                </svg>
                Leads Table
                {selectedLeads.length > 0 && (
                  <span className="ml-2 px-3 py-1 bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-sm rounded-full">
                    {selectedLeads.length} selected
                  </span>
                )}
              </h3>
            </div>
            
            {/* Table or Loading */}
            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-4 border-gradient-to-r from-blue-500 to-indigo-500 border-opacity-20"></div>
                  <div className="absolute top-0 left-0 w-12 h-12 rounded-full border-4 border-transparent border-t-blue-500 animate-spin"></div>
                </div>
                <div className="ml-4 text-gray-600">
                  <div className="text-lg font-medium">Loading leads...</div>
                  <div className="text-sm text-gray-500">Please wait while we fetch your data</div>
                </div>
              </div>
            ) : (
              <Table
                columns={columns}
                data={getCurrentLeads()}
                isLoading={false}
                onRowClick={(lead) => {
                  console.log('Lead clicked:', lead.id);
                }}
              />
            )}
          </div>
        </div>
      )}
      {/* Enhanced Empty State - only show if no leads and not loading */}
      {!isLoading && filteredLeads.length === 0 && (
        <div className="flex flex-col items-center justify-center min-h-[60vh] w-full">
          <div className="mx-auto mb-6 w-24 h-24 bg-gradient-to-br from-blue-100 to-indigo-200 rounded-full flex items-center justify-center">
            <svg className="w-12 h-12 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2 text-center">
            {searchTerm || activeStatus !== 'All' ? 'No leads found' : 'No leads yet'}
          </h3>
          <p className="text-lg text-gray-600 mb-8 max-w-md text-center">
            {searchTerm || activeStatus !== 'All'
              ? 'Try adjusting your search terms or filters to find the leads you\'re looking for.'
              : 'Get started by creating your first lead and begin building your sales pipeline.'}
          </p>
          {searchTerm || activeStatus !== 'All' ? (
            <div className="flex flex-col sm:flex-row gap-4 justify-center w-full items-center">
              <Button 
                variant="secondary"
                onClick={() => {
                  setSearchTerm('');
                  setActiveStatus('All');
                }}
                className="bg-gradient-to-r from-slate-500 to-gray-600 text-white border-0 shadow-lg hover:from-slate-600 hover:to-gray-700 transform hover:scale-105 transition-all duration-200"
              >
                <span className="flex items-center">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Clear Filters
                </span>
              </Button>
              <Button 
                onClick={() => setIsModalOpen(true)}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 border-0 shadow-lg hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200"
              >
                <span className="flex items-center">
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Add New Lead
                </span>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-4 w-full">
              <Button 
                onClick={() => setIsModalOpen(true)}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 border-0 shadow-lg hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 text-lg px-8 py-3"
              >
                <span className="flex items-center">
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Create Your First Lead
                </span>
              </Button>
              <div className="text-sm text-gray-500 max-w-lg mx-auto text-center">
                <p className="mb-2">Start by adding potential customers to track through your sales process:</p>
                <ul className="inline-block text-left space-y-1">
                  <li>• Capture contact information</li>
                  <li>• Track lead sources and status</li>
                  <li>• Convert qualified leads to jobs</li>
                  <li>• Monitor your sales pipeline</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
        {/* Enhanced Add Lead Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[95vh] overflow-hidden shadow-2xl transform transition-all">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white p-8">
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="p-3 bg-white bg-opacity-20 rounded-xl mr-4">
                    <PlusIcon className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">
                      Add New Lead
                    </h2>
                    <p className="text-purple-100 mt-1">
                      Create a new lead in your sales pipeline
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="text-white hover:bg-white hover:bg-opacity-20 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-purple-600 rounded-xl p-2"
                >
                  <XIcon className="w-8 h-8" />
                </button>
              </div>
            </div>
            
            {/* Modal Body */}
            <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
              <form onSubmit={handleSubmit} className="p-8">
                <div className="space-y-8">
                  {/* Lead Information Section */}
                  <div className="bg-gray-50 rounded-2xl p-6">
                    <h3 className="text-xl font-semibold mb-6 flex items-center text-gray-900">
                      <div className="p-2 bg-purple-100 rounded-lg mr-3">
                        <TagIcon className="w-6 h-6 text-purple-600" />
                      </div>
                      Lead Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Lead Name<span className="text-red-500 ml-1">*</span>
                        </label>
                        <Input
                          type="text"
                          name="name"
                          required
                          value={formData.name}
                          onChange={handleInputChange}
                          className="w-full h-12 text-lg font-medium"
                          placeholder="Enter the lead's name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Email
                        </label>
                        <Input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          className="w-full h-12 text-lg font-medium"
                          placeholder="Enter the lead's email"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Phone
                        </label>
                        <Input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          className="w-full h-12 text-lg font-medium"
                          placeholder="Enter the lead's phone number"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Status
                        </label>
                        <div className="relative">
                          <select
                            name="status"
                            value={formData.status}
                            onChange={handleInputChange}
                            className="w-full h-12 text-lg font-medium bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 shadow-sm hover:shadow-md appearance-none cursor-pointer"
                          >
                            {Object.values(LeadStatus).map(status => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </div>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Source
                        </label>
                        <div className="relative">
                          <select
                            name="source"
                            value={formData.source}
                            onChange={handleInputChange}
                            className="w-full h-12 text-lg font-medium bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 shadow-sm hover:shadow-md appearance-none cursor-pointer"
                          >
                            {Object.values(LeadSource).map(source => (
                              <option key={source} value={source}>{source}</option>
                            ))}
                          </select>
                          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Notes Section */}
                  <div className="bg-gray-50 rounded-2xl p-6">
                    <h3 className="text-xl font-semibold mb-4 text-gray-900">
                      Additional Information
                    </h3>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Notes
                      </label>
                      <textarea
                        name="notes"
                        value={formData.notes}
                        onChange={handleInputChange}
                        className="w-full h-32 text-lg font-medium bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 shadow-sm hover:shadow-md resize-none"
                        placeholder="Enter any additional notes about this lead..."
                      />
                    </div>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-3 pt-6 border-t border-gray-200">
                  <Button 
                    variant="secondary" 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="w-full sm:w-auto px-6 py-3 bg-gray-100 text-gray-700 border-0 rounded-xl hover:bg-gray-200 transition-all duration-200"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-0 rounded-xl hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 shadow-lg"
                  >
                    <span className="flex items-center justify-center">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Save Lead
                    </span>
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
        {/* Enhanced Change Status Modal */}
      {isChangeStatusModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="relative w-full max-w-md">
            {/* Modal Container with Glass Morphism */}
            <div className="relative bg-white/90 backdrop-blur-md rounded-3xl border border-white/50 shadow-2xl overflow-hidden">
              {/* Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-50/80 via-indigo-50/60 to-purple-50/80"></div>
              
              <div className="relative p-8">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full flex items-center justify-center mr-3">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h2 className="text-xl font-bold text-gray-800">Change Lead Status</h2>
                  </div>
                  <button 
                    className="w-8 h-8 rounded-full bg-gray-100/80 text-gray-500 hover:bg-gray-200/80 hover:text-gray-700 transition-all duration-200 flex items-center justify-center"
                    onClick={() => setIsChangeStatusModalOpen(false)}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                {/* Content */}
                <div className="mb-6">
                  <div className="p-4 bg-blue-50/80 backdrop-blur-sm rounded-2xl border border-blue-200/50 mb-6">
                    <p className="text-blue-800 text-sm">
                      <span className="font-semibold">
                        {selectedLeads.length} lead{selectedLeads.length !== 1 ? 's' : ''}
                      </span>
                      {' '}will be updated to the new status
                    </p>
                  </div>
                  
                  <div>
                    <label className="flex items-center text-sm font-semibold text-gray-700 mb-3">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      New Status
                    </label>
                    <div className="relative">
                      <select
                        value={newStatus}
                        onChange={(e) => setNewStatus(e.target.value as LeadStatus)}
                        className="w-full px-4 py-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 shadow-sm hover:shadow-md appearance-none cursor-pointer"
                      >
                        {Object.values(LeadStatus).map(status => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-3 pt-6 border-t border-gray-200/50">
                  <Button 
                    variant="secondary" 
                    onClick={() => setIsChangeStatusModalOpen(false)}
                    className="w-full sm:w-auto px-6 py-3 bg-gray-100 text-gray-700 border-0 rounded-xl hover:bg-gray-200 transition-all duration-200"
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={bulkChangeStatus}
                    className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-0 rounded-xl hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 shadow-lg"
                  >
                    <span className="flex items-center justify-center">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Update Status
                    </span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
        {/* Enhanced Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="relative w-full max-w-md">
            {/* Modal Container with Glass Morphism */}
            <div className="relative bg-white/90 backdrop-blur-md rounded-3xl border border-white/50 shadow-2xl overflow-hidden">
              {/* Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-red-50/80 via-orange-50/60 to-yellow-50/80"></div>
              
              <div className="relative p-8">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-orange-500 rounded-full flex items-center justify-center mr-3">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L4.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    </div>
                    <h2 className="text-xl font-bold text-gray-800">Delete Leads</h2>
                  </div>
                  <button 
                    className="w-8 h-8 rounded-full bg-gray-100/80 text-gray-500 hover:bg-gray-200/80 hover:text-gray-700 transition-all duration-200 flex items-center justify-center"
                    onClick={() => setIsDeleteModalOpen(false)}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                {/* Warning Content */}
                <div className="mb-6">
                  <div className="p-4 bg-red-50/80 backdrop-blur-sm rounded-2xl border border-red-200/50 mb-4">
                    <div className="flex items-start">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L4.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <h3 className="text-sm font-semibold text-red-800">Warning</h3>
                        <p className="text-sm text-red-700 mt-1">
                          You are about to permanently delete{' '}
                          <span className="font-semibold">
                            {selectedLeads.length} lead{selectedLeads.length !== 1 ? 's' : ''}
                          </span>
                          . This action cannot be undone.
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-amber-50/80 backdrop-blur-sm rounded-2xl border border-amber-200/50">
                    <div className="flex items-start">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm text-amber-700">
                          Consider changing the lead status instead of deleting if you want to archive them.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-3 pt-6 border-t border-gray-200/50">
                  <Button 
                    variant="secondary" 
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="w-full sm:w-auto px-6 py-3 bg-gray-100 text-gray-700 border-0 rounded-xl hover:bg-gray-200 transition-all duration-200"
                  >
                    Cancel
                  </Button>
                  <Button 
                    variant="danger"
                    onClick={bulkDeleteLeads}
                    className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white border-0 rounded-xl hover:from-red-700 hover:to-red-800 transform hover:scale-105 transition-all duration-200 shadow-lg"
                  >
                    <span className="flex items-center justify-center">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete Permanently
                    </span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
        {/* Enhanced Convert Lead Modal */}
      {showConvertModal && selectedLead && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="relative w-full max-w-md">
            {/* Modal Container with Glass Morphism */}
            <div className="relative bg-white/90 backdrop-blur-md rounded-3xl border border-white/50 shadow-2xl overflow-hidden">
              {/* Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-green-50/80 via-emerald-50/60 to-teal-50/80"></div>
              
              <div className="relative p-8">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center">
                    <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center mr-3">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                    </div>
                    <h2 className="text-xl font-bold text-gray-800">Convert Lead</h2>
                  </div>
                  <button 
                    className="w-8 h-8 rounded-full bg-gray-100/80 text-gray-500 hover:bg-gray-200/80 hover:text-gray-700 transition-all duration-200 flex items-center justify-center"
                    onClick={() => setShowConvertModal(false)}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                {/* Content */}
                <div className="mb-6">
                  {/* Lead Info */}
                  <div className="p-4 bg-blue-50/80 backdrop-blur-sm rounded-2xl border border-blue-200/50 mb-6">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-semibold text-blue-800">{selectedLead.name}</p>
                        <p className="text-xs text-blue-600">{selectedLead.email}</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Conversion Info */}
                  <div className="p-4 bg-green-50/80 backdrop-blur-sm rounded-2xl border border-green-200/50">
                    <div className="flex items-start">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <h3 className="text-sm font-semibold text-green-800">Convert to Client</h3>
                        <p className="text-sm text-green-700 mt-1">
                          This will convert the lead into a client and move them to your clients list. 
                          This action cannot be undone.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-3 pt-6 border-t border-gray-200/50">
                  <Button 
                    variant="secondary" 
                    onClick={() => setShowConvertModal(false)}
                    className="w-full sm:w-auto px-6 py-3 bg-gray-100 text-gray-700 border-0 rounded-xl hover:bg-gray-200 transition-all duration-200"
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
                    className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white border-0 rounded-xl hover:from-green-700 hover:to-emerald-700 transform hover:scale-105 transition-all duration-200 shadow-lg"
                  >
                    <span className="flex items-center justify-center">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                      </svg>
                      Convert to Client
                    </span>
                  </Button>
                </div>
              </div>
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
              const response = await api.post(`/leads/${selectedLead.id}/convert-to-job`, jobData);              const { job } = response.data;
              fetchLeads();
              setShowConvertModal(false);
              toastService.success('Lead successfully converted to job');
              history.push(`/jobs/${job.jobNumber}`);
            } catch (err) {
              const apiError = err as APIError;
              setError(apiError.message || 'Failed to convert lead to job');
              console.error('Error converting lead to job:', err);
            }          }}
        />
      )}
      </div>
    </div>
  );
};

export default LeadsPage;
