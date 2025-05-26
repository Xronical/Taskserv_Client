import React, { useState, useEffect, useRef } from 'react';
import { useHistory } from 'react-router-dom';
import { api } from '../utils/apiConfig';
import { Table } from '../components/Table';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { APIError } from '../utils/apiTypes';

// Helper function to get column preferences from localStorage
export const getJobsColumnPreferences = () => {
  const savedColumns = localStorage.getItem('jobsColumnPreferences');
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

// Enum for job status - matches backend
enum JobStatus {
  Submitted = 'Submitted',
  InProgress = 'InProgress',
  Pending = 'Pending',
  WaitingOnParts = 'WaitingOnParts',
  AwaitingApproval = 'AwaitingApproval',
  Unscheduled = 'Unscheduled',
  Completed = 'Completed',
  Cancelled = 'Cancelled'
}

// For formatting dates
const formatDate = (dateString: string | undefined | null): string => {
  if (!dateString) return 'Not scheduled';
  const date = new Date(dateString);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

// For calculating time in status
const getTimeInStatus = (updatedAt: string): string => {
  const updated = new Date(updatedAt);
  const now = new Date();
  const diffMs = now.getTime() - updated.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  if (diffDays > 0) {
    return `${diffDays}d ${diffHours}h`;
  }
  return `${diffHours}h`;
};

// For truncating text
const truncateText = (text: string | undefined, maxLength: number = 20): string => {
  if (!text) return '';
  return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
};

// Interfaces for our data
interface ClientTag {
  id: number;
  name: string;
}

interface Client {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  zipCode?: string;
  tags?: ClientTag[];
}

interface JobType {
  id: number;
  name: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface Invoice {
  id: number;
  total: number;
  balance: number;
}

interface Lead {
  id: number;
  source?: string;
}

interface Job {
  id: number;
  title: string;
  description?: string;
  status: JobStatus;
  scheduledAt?: string;
  endTime?: string;
  createdAt: string;
  updatedAt: string;
  userId?: number;
  estimateId?: number;
  clientId: number;
  jobTypeId?: number;
  leadId?: number;
  client: Client;
  jobType?: JobType;
  user?: User;
  createdBy?: User;
  invoice?: Invoice;
  lead?: Lead;
  // Job-specific fields
  jobAddress?: string;
  jobUnit?: string;
  jobCity?: string;
  jobState?: string;
  jobZipCode?: string;
  jobCountry?: string;
  jobContactName?: string;
  jobContactPhone?: string;
  jobContactEmail?: string;
  tags?: string[];
}

// Pagination settings
type PaginationOption = 10 | 25 | 50;
const paginationOptions: PaginationOption[] = [10, 25, 50];

const JobsPage: React.FC = () => {
  const history = useHistory();
  
  // State
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<JobStatus | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [showUnpaidOnly, setShowUnpaidOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<PaginationOption>(10);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isColumnFilterOpen, setIsColumnFilterOpen] = useState(false);
  // State for showing save feedback
  const [showSaveFeedback, setShowSaveFeedback] = useState(false);
  
  // Ref for the column filter dropdown
  const columnFilterRef = useRef<HTMLDivElement>(null);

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

  // Define all available columns
  const allColumns = [
    { id: 'jobId', header: 'Job ID', selected: true },
    { id: 'clientName', header: 'Client Name', selected: true },
    { id: 'tags', header: 'Tags', selected: true },
    { id: 'jobType', header: 'Job Type', selected: true },
    { id: 'schedule', header: 'Schedule', selected: true },
    { id: 'phone', header: 'Phone', selected: true },
    { id: 'email', header: 'Email', selected: true },
    { id: 'tech', header: 'Tech', selected: true },
    { id: 'address', header: 'Address', selected: true },
    { id: 'source', header: 'Source', selected: true },
    { id: 'status', header: 'Status', selected: true },
    { id: 'timeInStatus', header: 'Time in Status', selected: true },
    { id: 'total', header: 'Total', selected: true },
    { id: 'actions', header: 'Actions', selected: true },
  ];
  
  const [visibleColumns, setVisibleColumns] = useState(allColumns);

  // Load saved column preferences from localStorage
  useEffect(() => {
    const savedColumns = localStorage.getItem('jobsColumnPreferences');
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

  // Fetch jobs on component mount
  useEffect(() => {
    fetchJobs();
  }, []);

  // Apply filters when jobs, activeTab, searchTerm, or showUnpaidOnly changes
  useEffect(() => {
    if (Array.isArray(jobs)) {
      applyFilters();
    }
  }, [jobs, activeTab, searchTerm, showUnpaidOnly]);

  // Fetch jobs from API
  const fetchJobs = async () => {
    setIsLoading(true);
    setError(null);
    
    try {      const response = await api.get('/jobs');
      const jobData = Array.isArray(response.data) ? response.data : (response.data.data || []);
      setJobs(jobData);
      setFilteredJobs(jobData); // Initialize filteredJobs at the same time
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to load jobs');
      console.error('Error fetching jobs:', err);
      setJobs([]);
      setFilteredJobs([]);
    } finally {
      setIsLoading(false);
    };
  };

  // Apply filters to jobs
  const applyFilters = () => {
    if (!Array.isArray(jobs)) {
      setFilteredJobs([]);
      return;
    }
    
    let result = [...jobs];
    
    // Filter by status
    if (activeTab !== 'All') {
      result = result.filter(job => job.status === activeTab);
    }
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(job => 
        job.title.toLowerCase().includes(term) ||
        job.client.name.toLowerCase().includes(term) ||
        job.client.email?.toLowerCase().includes(term) ||
        job.client.phone?.toLowerCase().includes(term) ||
        job.user?.name.toLowerCase().includes(term)
      );
    }
    
    // Filter unpaid jobs
    if (showUnpaidOnly) {
      result = result.filter(job => job.invoice?.balance && job.invoice.balance > 0);
    }
    
    setFilteredJobs(result);
    setCurrentPage(1); // Reset to first page when filters change
  };

  // Handle tab change
  const handleTabChange = (status: JobStatus | 'All') => {
    setActiveTab(status);
  };

  // Get current page of jobs
  const getCurrentJobs = (): Job[] => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return filteredJobs.slice(indexOfFirstItem, indexOfLastItem);
  };
  // Determine if a job is overdue
  const isJobOverdue = (job: Job): boolean => {
    if (!job.scheduledAt) return false;
    const now = new Date();
    const scheduledDate = new Date(job.scheduledAt);
    return scheduledDate < now && job.status !== JobStatus.Completed && job.status !== JobStatus.Cancelled;
  };  // Toggle column visibility
  const toggleColumnVisibility = (columnId: string) => {
    setVisibleColumns(prevColumns => {
      const newColumns = prevColumns.map(col => 
        col.id === columnId ? { ...col, selected: !col.selected } : col
      );
      // Save to localStorage
      localStorage.setItem('jobsColumnPreferences', JSON.stringify(newColumns));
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
    localStorage.setItem('jobsColumnPreferences', JSON.stringify(resetColumns));
    // Show save feedback
    showTemporarySaveFeedback();
  };

  // Function to show a brief save feedback message
  const showTemporarySaveFeedback = () => {
    setShowSaveFeedback(true);
    setTimeout(() => {
      setShowSaveFeedback(false);
    }, 2000); // Hide after 2 seconds
  };

  // Column definitions for the table - filtered by visibility
  const columns = [
    // Only include columns that are marked as visible
    ...visibleColumns
      .filter(col => col.selected)
      .map(col => {
        switch(col.id) {          case 'jobId':
            return { 
              header: 'Job ID', 
              accessor: (job: Job) => (
                <div className="flex items-center">
                  <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded font-mono text-xs mr-2">#{job.id}</span>
                  <span className="font-medium text-gray-900">{job.title ? truncateText(job.title, 15) : `Job #${job.id}`}</span>
                </div>
              )
            };          case 'clientName':
            return { 
              header: 'Client Name', 
              accessor: (job: Job) => (
                <div className="flex items-center">
                  <div>
                    <div className={`font-medium ${isJobOverdue(job) ? 'text-red-600' : 'text-gray-900'}`}>
                      {job.client.name}
                    </div>
                    {job.client.phone && (
                      <div className="text-xs text-gray-500">{job.client.phone}</div>
                    )}
                  </div>
                  {isJobOverdue(job) && (
                    <span className="ml-2 flex-shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </span>
                  )}
                </div>
              )
            };case 'tags':
            return {
              header: 'Tags',
              accessor: (job: Job) => (
                <div className="flex flex-wrap gap-1.5">
                  {(job.tags && job.tags.length > 0)
                    ? job.tags.map((tag, idx) => (
                        <span key={idx} className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs rounded-full border border-blue-100 shadow-sm flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-1.5"></span>
                          {tag}
                        </span>
                      ))
                    : <span className="text-gray-400 text-xs">No Tags</span>}
                </div>
              )
            };          case 'jobType':
            return { 
              header: 'Job Type', 
              accessor: (job: Job) => job.jobType ? (
                <div className="flex items-center">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                    {job.jobType.name}
                  </span>
                </div>
              ) : (
                <span className="text-gray-400 text-sm">Not Specified</span>
              )
            };case 'schedule':
            return { 
              header: 'Schedule', 
              accessor: (job: Job) => (
                <div className={`flex flex-col ${isJobOverdue(job) ? 'text-red-600' : ''}`}>
                  <div className="flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 mr-1.5 ${isJobOverdue(job) ? 'text-red-500' : 'text-gray-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="font-medium">
                      {job.scheduledAt ? new Date(job.scheduledAt).toLocaleDateString() : 'Not scheduled'}
                    </span>
                  </div>
                  {job.scheduledAt && (
                    <div className="ml-5.5 text-xs mt-1">
                      <span className={`${isJobOverdue(job) ? 'text-red-500' : 'text-gray-500'}`}>
                        {new Date(job.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {job.endTime && (
                        <span className={`${isJobOverdue(job) ? 'text-red-500' : 'text-gray-500'}`}>
                          {' - '}
                          {new Date(job.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                  )}
                  {isJobOverdue(job) && (
                    <div className="mt-1 text-xs bg-red-50 text-red-700 px-2 py-0.5 rounded-full inline-flex items-center self-start">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      Overdue
                    </div>
                  )}
                </div>
              )
            };          case 'phone':
            return {
              header: 'Phone',
              accessor: (job: Job) => {
                const phone = job.jobContactPhone || job.client.phone;
                return phone ? (
                  <div className="flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <span className="text-sm text-gray-600">{phone}</span>
                  </div>
                ) : (
                  <span className="text-gray-400 text-sm">No Phone</span>
                );
              }
            };case 'email':
            return {
              header: 'Email',
              accessor: (job: Job) => {
                const email = job.jobContactEmail || job.client.email;
                return email ? (
                  <div className="flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <span className="text-sm text-gray-600" title={email}>
                      {truncateText(email, 20)}
                    </span>
                  </div>
                ) : (
                  <span className="text-gray-400 text-sm">No Email</span>
                );
              }
            };          case 'tech':
            return { 
              header: 'Tech', 
              accessor: (job: Job) => job.user ? (
                <div className="flex items-center">
                  <span className="font-medium text-gray-900">{job.user.name}</span>
                </div>
              ) : (
                <div className="flex items-center text-gray-500">
                  <span className="text-sm">Unassigned</span>
                </div>
              )
            };case 'address':
            return {
              header: 'Address',
              accessor: (job: Job) => {
                const address = job.jobAddress || job.client.address;
                const city = job.jobCity || job.client.city;
                const zipCode = job.jobZipCode || job.client.zipCode;
                
                const fullAddress = [address, city, zipCode].filter(Boolean).join(', ');
                
                return fullAddress ? (
                  <div className="flex items-start">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400 mr-1.5 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-sm text-gray-600" title={fullAddress}>
                      {truncateText(fullAddress, 30)}
                    </span>
                  </div>
                ) : (
                  <span className="text-gray-400 text-sm">No Address</span>
                );
              }
            };          case 'source':
            return { 
              header: 'Source', 
              accessor: (job: Job) => job.lead?.source ? (
                <div className="flex items-center">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-teal-50 text-teal-700 border border-teal-100">
                    {job.lead.source}
                  </span>
                </div>
              ) : (
                <span className="text-gray-400 text-sm">Unknown</span>
              )
            };case 'status':
            return { 
              header: 'Status', 
              accessor: (job: Job) => (
                <span className={`px-3 py-1.5 text-xs font-medium rounded-full inline-flex items-center ${getStatusBadgeColor(job.status)}`}>
                  <span className={`w-2 h-2 rounded-full mr-1.5 ${getStatusDotColor(job.status)}`}></span>
                  {job.status.replace(/([A-Z])/g, ' $1').trim()}
                </span>
              )
            };          case 'timeInStatus':
            return { 
              header: 'Time in Status', 
              accessor: (job: Job) => (
                <span className="px-3 py-1.5 bg-gray-50 text-gray-700 text-xs rounded-full shadow-sm border border-gray-100 flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {getTimeInStatus(job.updatedAt)}
                </span>
              )
            };          case 'total':
            return { 
              header: 'Total', 
              accessor: (job: Job) => job.invoice ? (
                <div>
                  <div className="font-medium">${job.invoice.total.toFixed(2)}</div>
                  {job.invoice.balance > 0 && (
                    <div className="flex items-center text-red-600 text-xs mt-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Unpaid: ${job.invoice.balance.toFixed(2)}
                    </div>
                  )}
                </div>
              ) : <span className="text-gray-400 text-sm">No Invoice</span>
            };          case 'actions':
            return { 
              header: 'Actions', 
              accessor: (job: Job) => (
                <div className="flex space-x-2">
                  <Button 
                    variant="secondary"
                    size="sm"
                    className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 shadow-sm"
                    onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                      e.stopPropagation();
                      // Navigate to job details page
                      history.push(`/jobs/${job.id}`);
                    }}
                  >
                    <div className="flex items-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      View
                    </div>
                  </Button>
                </div>
              )
            };
          default:
            return { header: col.header, accessor: (job: Job) => 'N/A' };
        }
      })
  ];
  // Get status badge color based on status
  const getStatusBadgeColor = (status: JobStatus): string => {
    switch (status) {
      case JobStatus.Submitted:
        return 'bg-blue-50 text-blue-700';
      case JobStatus.InProgress:
        return 'bg-green-50 text-green-700';
      case JobStatus.Pending:
        return 'bg-yellow-50 text-yellow-700';
      case JobStatus.WaitingOnParts:
        return 'bg-purple-50 text-purple-700';
      case JobStatus.AwaitingApproval:
        return 'bg-orange-50 text-orange-700';
      case JobStatus.Unscheduled:
        return 'bg-gray-50 text-gray-700';
      case JobStatus.Completed:
        return 'bg-green-50 text-green-700';
      case JobStatus.Cancelled:
        return 'bg-red-50 text-red-700';
      default:
        return 'bg-gray-50 text-gray-700';
    }
  };

  // Get status dot color based on status
  const getStatusDotColor = (status: JobStatus): string => {
    switch (status) {
      case JobStatus.Submitted:
        return 'bg-blue-500';
      case JobStatus.InProgress:
        return 'bg-green-500';
      case JobStatus.Pending:
        return 'bg-yellow-500';
      case JobStatus.WaitingOnParts:
        return 'bg-purple-500';
      case JobStatus.AwaitingApproval:
        return 'bg-orange-500';
      case JobStatus.Unscheduled:
        return 'bg-gray-500';
      case JobStatus.Completed:
        return 'bg-green-500';
      case JobStatus.Cancelled:
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div className="flex items-center mb-4 md:mb-0">
          <div className="bg-blue-50 p-2 rounded-lg mr-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Jobs Management</h1>
            <p className="text-sm text-gray-500">View and manage your service jobs</p>
          </div>
        </div>
        <Button onClick={() => history.push('/jobs/new')} className="shadow-sm">
          <div className="flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Create New Job
          </div>
        </Button>
      </div>

      {/* Status summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex justify-between items-start">
            <div className="bg-blue-50 p-2 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {jobs.filter(job => job.status === JobStatus.InProgress).length}
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-sm font-medium text-gray-600">In Progress</h3>
            <div className="mt-1 text-xs text-gray-500">Active jobs currently being worked on</div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex justify-between items-start">
            <div className="bg-amber-50 p-2 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {jobs.filter(job => job.status === JobStatus.Pending || job.status === JobStatus.WaitingOnParts || job.status === JobStatus.AwaitingApproval).length}
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-sm font-medium text-gray-600">Pending</h3>
            <div className="mt-1 text-xs text-gray-500">Jobs waiting for parts or approval</div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex justify-between items-start">
            <div className="bg-green-50 p-2 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {jobs.filter(job => job.status === JobStatus.Completed).length}
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-sm font-medium text-gray-600">Completed</h3>
            <div className="mt-1 text-xs text-gray-500">Successfully finished jobs</div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex justify-between items-start">
            <div className="bg-red-50 p-2 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-2xl font-bold text-gray-900">
              {jobs.filter(job => isJobOverdue(job)).length}
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-sm font-medium text-gray-600">Overdue</h3>
            <div className="mt-1 text-xs text-gray-500">Jobs past their scheduled date</div>
          </div>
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
        </div>
      )}      {/* Filter tabs */}
      <div className="mb-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-2">
          <div className="flex overflow-x-auto gap-1 px-2 flex-nowrap">
            <button
              className={`py-2 px-4 text-sm font-medium rounded-md transition duration-150 flex items-center whitespace-nowrap ${
                activeTab === 'All' 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
              onClick={() => handleTabChange('All')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
              All Jobs
            </button>
            {[
              JobStatus.Submitted,
              JobStatus.InProgress,
              JobStatus.Pending,
              JobStatus.WaitingOnParts,
              JobStatus.AwaitingApproval,
              JobStatus.Unscheduled,
              JobStatus.Completed,
              JobStatus.Cancelled
            ].map(status => (
              <button
                key={status}
                className={`py-2 px-4 text-sm font-medium rounded-md transition duration-150 flex items-center whitespace-nowrap ${
                  activeTab === status 
                    ? 'bg-blue-600 text-white shadow-sm' 
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
                onClick={() => handleTabChange(status)}
              >
                <span className={`w-2 h-2 rounded-full mr-1.5 ${getStatusDotColor(status)}`}></span>
                {status.replace(/([A-Z])/g, ' $1').trim()}
              </button>
            ))}
          </div>
        </div>
      </div>      {/* Search and filters */}
      <div className="mb-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5">
              <label htmlFor="search-jobs" className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <Input
                  id="search-jobs"
                  placeholder="Search by name, client, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full bg-white shadow-sm border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
            </div>
            
            <div className="md:col-span-7 flex flex-wrap items-end gap-3">
              <div className="flex-grow min-w-[200px]">
                <label htmlFor="job-filter" className="block text-sm font-medium text-gray-700 mb-1">Quick Filters</label>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center bg-white px-3 py-2 rounded-lg border border-gray-300 shadow-sm hover:border-gray-400 transition duration-150">
                    <input
                      type="checkbox"
                      id="unpaid-filter"
                      checked={showUnpaidOnly}
                      onChange={() => setShowUnpaidOnly(!showUnpaidOnly)}
                      className="form-checkbox h-5 w-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <label htmlFor="unpaid-filter" className="ml-2 text-sm text-gray-700 cursor-pointer">
                      Show unpaid jobs
                    </label>
                  </div>
                </div>
              </div>
              
              {/* Column filter button */}
              <div className="relative" ref={columnFilterRef}>
                <Button
                  variant="secondary"
                  className="bg-white shadow-sm border-gray-300 hover:bg-gray-50 h-[42px]"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsColumnFilterOpen(!isColumnFilterOpen);
                  }}
                >
                  <span className="flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                    </svg>
                    Customize Columns
                  </span>
                </Button>
                {/* Column filter dropdown */}
                {isColumnFilterOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg z-10 p-4 border border-gray-200">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-sm font-medium text-gray-900">Customize Columns</h3>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="text-xs bg-gray-50 hover:bg-gray-100"
                        onClick={resetColumnVisibility}
                      >
                        Reset All
                      </Button>
                    </div>
                    <div className="text-xs text-gray-500 mb-3">
                      Choose which columns to display in the table.
                      {showSaveFeedback && (
                        <span className="ml-1 text-green-600 font-medium animate-pulse">
                          ✓ Saved!
                        </span>
                      )}
                    </div>
                    <div className="max-h-60 overflow-y-auto pr-1">
                      {visibleColumns.map(column => (
                        <div key={column.id} className="py-1.5 border-b border-gray-100 last:border-b-0">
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
        </div>
      </div>      {/* Table */}
      <div className="bg-white rounded-lg overflow-hidden mb-6">
        <div className="mb-4 flex justify-between items-center px-6 pt-6">
          <h2 className="text-lg font-medium text-gray-900 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            Jobs List
            {filteredJobs.length > 0 && (
              <span className="ml-2 px-2.5 py-0.5 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                {filteredJobs.length}
              </span>
            )}
          </h2>
          {activeTab !== 'All' && (
            <div className="text-sm text-gray-500">
              Filtered by: <span className="font-medium text-blue-600">{activeTab.replace(/([A-Z])/g, ' $1').trim()}</span>
            </div>
          )}
        </div>
        <Table
          columns={columns}
          data={getCurrentJobs()}
          isLoading={isLoading}
          onRowClick={(job) => {
            // Handle row click - navigate to job details
            history.push(`/jobs/${job.id}`);
          }}
        />
      </div>      {/* Pagination */}
      {!isLoading && filteredJobs.length > 0 && (
        <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 flex flex-col md:flex-row items-center justify-between">
          <div className="mb-4 md:mb-0 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
            </svg>
            <span className="text-sm text-gray-700 font-medium">
              Showing <span className="text-blue-600">{(currentPage - 1) * itemsPerPage + 1}-{Math.min(currentPage * itemsPerPage, filteredJobs.length)}</span> of <span className="text-blue-600">{filteredJobs.length}</span> jobs
            </span>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <label htmlFor="per-page-select" className="text-sm text-gray-600">Per Page:</label>
              <select
                id="per-page-select"
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value) as PaginationOption)}
                className="form-select rounded-md border-gray-300 py-1 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white shadow-sm"
              >
                {paginationOptions.map(option => (
                  <option key={option} value={option}>
                    {option} rows
                  </option>
                ))}
              </select>
            </div>
            
            <div className="flex shadow-sm">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-2 py-1 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M15.707 15.707a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 010 1.414zm-6 0a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 011.414 1.414L5.414 10l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                </svg>
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-gray-300 border-l-0 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center transition-colors duration-150"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Prev
              </button>
              <div className="px-4 py-1 border border-gray-300 border-l-0 bg-blue-50 text-sm font-medium text-blue-700">
                {currentPage}
              </div>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredJobs.length / itemsPerPage)))}
                disabled={currentPage >= Math.ceil(filteredJobs.length / itemsPerPage)}
                className="px-3 py-1 border border-gray-300 border-l-0 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center transition-colors duration-150"
              >
                Next
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <button
                onClick={() => setCurrentPage(Math.ceil(filteredJobs.length / itemsPerPage))}
                disabled={currentPage >= Math.ceil(filteredJobs.length / itemsPerPage)}
                className="px-2 py-1 rounded-r-md border border-gray-300 border-l-0 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10.293 15.707a1 1 0 010-1.414L14.586 10l-4.293-4.293a1 1 0 111.414-1.414l5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  <path fillRule="evenodd" d="M4.293 15.707a1 1 0 010-1.414L8.586 10 4.293 5.707a1 1 0 011.414-1.414l5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
        {/* Empty state */}
      {!isLoading && filteredJobs.length === 0 && (
        <div className="text-center py-12 px-4 bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="bg-gray-50 rounded-full h-20 w-20 flex items-center justify-center mx-auto mb-4">
            <svg className="h-10 w-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h3 className="mt-2 text-lg font-medium text-gray-900">No jobs found</h3>
          <p className="mt-2 text-sm text-gray-500 max-w-md mx-auto">
            {activeTab !== 'All' 
              ? `No jobs with status "${activeTab.replace(/([A-Z])/g, ' $1').trim()}" were found.` 
              : searchTerm 
                ? `No jobs matching "${searchTerm}" were found. Try using different search terms.` 
                : showUnpaidOnly 
                  ? 'There are no unpaid jobs in the system currently.' 
                  : 'You haven\'t created any jobs yet. Get started by creating your first job.'}
          </p>
          <div className="mt-6">
            <Button 
              onClick={() => history.push('/jobs/new')}
              className="shadow-sm px-5"
            >
              <div className="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create New Job
              </div>
            </Button>
          </div>
        </div>
      )}
        {/* Create Job Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-3xl shadow-xl">
            <div className="flex justify-between items-center mb-6 border-b border-gray-200 pb-4">
              <div className="flex items-center">
                <div className="bg-blue-50 p-2 rounded-lg mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-gray-900">Create New Job</h2>
              </div>
              <button 
                className="text-gray-500 hover:text-gray-700 transition duration-150"
                onClick={() => setIsCreateModalOpen(false)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {/* This would be a form with fields for creating a new job */}
            <div className="py-10 text-center text-gray-500">
              <div className="bg-gray-50 rounded-full h-16 w-16 flex items-center justify-center mx-auto mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <p className="text-sm">Job creation form would be implemented here.</p>
            </div>
            
            <div className="flex justify-end mt-6 space-x-3 border-t border-gray-200 pt-4">
              <Button 
                variant="secondary" 
                onClick={() => setIsCreateModalOpen(false)}
                className="shadow-sm"
              >
                Cancel
              </Button>
              <Button className="shadow-sm">
                Create Job
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobsPage;
