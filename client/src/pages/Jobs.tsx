import React, { useState, useEffect, useRef } from 'react';
import { useHistory } from 'react-router-dom';
import { api } from '../utils/apiConfig';
import { Table } from '../components/Table';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card } from '../components/Card';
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
  clientNumber: number; // Company-specific client number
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
  jobNumber: number; // Company-specific job number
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
  const [showFinishedJobs, setShowFinishedJobs] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<PaginationOption>(10);  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isColumnFilterOpen, setIsColumnFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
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
  // Apply filters when jobs, activeTab, searchTerm, showUnpaidOnly, or showFinishedJobs changes
  useEffect(() => {
    if (Array.isArray(jobs)) {
      applyFilters();
    }
  }, [jobs, activeTab, searchTerm, showUnpaidOnly, showFinishedJobs]);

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
    
    // Filter out completed and cancelled jobs if showFinishedJobs is false
    if (!showFinishedJobs && activeTab === 'All') {
      result = result.filter(job => 
        job.status !== JobStatus.Completed && 
        job.status !== JobStatus.Cancelled
      );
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
    return filteredJobs.slice(indexOfFirstItem, indexOfLastItem);  };
  
  // Render job card for grid view
  const renderJobCard = (job: Job) => {
    const isOverdue = isJobOverdue(job);
    const fullAddress = [job.jobAddress, job.jobCity, job.jobZipCode]
      .filter(Boolean).join(', ');

    return (      <div
        key={job.id}
        className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-lg hover:border-blue-300 transition-all duration-300 cursor-pointer transform hover:scale-[1.02] group"
        onClick={() => history.push(`/jobs/${job.jobNumber}`)}
      >
        {/* Card Header */}
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center space-x-3">              <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center group-hover:from-blue-200 group-hover:to-indigo-200 transition-colors">
                <span className="text-blue-600 font-bold text-sm">#{job.jobNumber}</span>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 text-lg group-hover:text-blue-700 transition-colors">
                  {job.title || `Job #${job.jobNumber}`}
                </h3>
                <p className="text-sm text-gray-500">{job.client.name}</p>
              </div>
            </div>
            <span className={`px-3 py-1.5 text-xs font-medium rounded-full inline-flex items-center ${getStatusBadgeColor(job.status)}`}>
              <span className={`w-2 h-2 rounded-full mr-1.5 ${getStatusDotColor(job.status)}`}></span>
              {job.status.replace(/([A-Z])/g, ' $1').trim()}
            </span>
          </div>
          
          {/* Tags */}
          {job.tags && job.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {job.tags.slice(0, 3).map((tag, idx) => (
                <span key={idx} className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full border border-blue-100">
                  {tag}
                </span>
              ))}
              {job.tags.length > 3 && (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                  +{job.tags.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* Card Body */}
        <div className="p-6 space-y-4">
          {/* Schedule Info */}
          <div className="flex items-center space-x-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isOverdue ? 'bg-red-100' : 'bg-gray-100'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${isOverdue ? 'text-red-600' : 'text-gray-600'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className={`text-sm font-medium ${isOverdue ? 'text-red-600' : 'text-gray-900'}`}>
                {job.scheduledAt ? new Date(job.scheduledAt).toLocaleDateString() : 'Not scheduled'}
              </p>
              {job.scheduledAt && (
                <p className={`text-xs ${isOverdue ? 'text-red-500' : 'text-gray-500'}`}>
                  {new Date(job.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {job.endTime && ` - ${new Date(job.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                </p>
              )}
            </div>
          </div>

          {/* Contact Info */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-gray-900">{job.client.phone || 'No phone'}</p>
              <p className="text-xs text-gray-500">{job.client.email || 'No email'}</p>
            </div>
          </div>

          {/* Address */}
          {fullAddress && (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center mt-0.5">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">{fullAddress}</p>
            </div>
          )}

          {/* Job Type and Tech */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center space-x-2">
              {job.jobType && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {job.jobType.name}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              {job.user && (
                <div className="flex items-center space-x-1">
                  <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center">
                    <span className="text-xs font-medium text-gray-600">{job.user.name.charAt(0)}</span>
                  </div>
                  <span className="text-xs text-gray-600">{job.user.name}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Card Footer */}
        {(job.invoice || isOverdue) && (
          <div className="px-6 py-3 bg-gray-50 border-t border-gray-100">
            <div className="flex items-center justify-between">
              {job.invoice && (
                <div className="text-sm">
                  <span className="text-gray-600">Total: </span>
                  <span className="font-semibold text-gray-900">${job.invoice.total.toFixed(2)}</span>
                  {job.invoice.balance > 0 && (
                    <span className="ml-2 text-red-600 text-xs">
                      Unpaid: ${job.invoice.balance.toFixed(2)}
                    </span>
                  )}
                </div>
              )}
              {isOverdue && (
                <div className="flex items-center text-red-600">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-xs font-medium">Overdue</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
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
      .map(col => {        switch(col.id) {          case 'jobId':
            return { 
              header: 'Job #', 
              accessor: (job: Job) => (
                <div className="flex items-center">
                  <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded font-mono text-xs mr-2">#{job.jobNumber}</span>
                  <span className="font-medium text-gray-900">{job.title ? truncateText(job.title, 15) : `Job #${job.jobNumber}`}</span>
                </div>
              )
            };case 'clientName':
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
              header: 'Service Address',
              accessor: (job: Job) => {
                const address = job.jobAddress;
                const city = job.jobCity;
                const zipCode = job.jobZipCode;
                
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
                    className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50 shadow-sm"                    onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                      e.stopPropagation();
                      // Navigate to job details page
                      history.push(`/jobs/${job.jobNumber}`);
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="px-4 py-6 sm:px-6 lg:px-8 max-w-full mx-auto">        {/* Enhanced Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8">
          <div className="mb-6 lg:mb-0">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent mb-2">
              Jobs
            </h1>
            <p className="text-slate-600 text-lg">
              Manage and track your service jobs
            </p>
          </div>
          
          <div className="flex flex-wrap gap-3">
            {/* View Toggle */}
            <div className="flex bg-white rounded-xl p-1.5 shadow-sm border border-slate-200">
              <button
                onClick={() => setViewMode('table')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center space-x-2 ${
                  viewMode === 'table'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 6h18m-9 8h9" />
                </svg>
                <span>Table</span>
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 flex items-center space-x-2 ${
                  viewMode === 'grid'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                <span>Cards</span>
              </button>
            </div>
            
            <Button 
              onClick={() => history.push('/jobs/new')} 
              className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <div className="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Create New Job
              </div>
            </Button>
          </div>
        </div>{/* Enhanced Status Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-lg transition-all duration-300 transform hover:scale-105">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-emerald-100 rounded-xl flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="text-3xl font-bold text-slate-800">
                {jobs.filter(job => job.status === JobStatus.InProgress).length}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-600 mb-1">In Progress</h3>
              <div className="text-xs text-slate-500">Active jobs currently being worked on</div>
            </div>
          </div>          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-lg transition-all duration-300 transform hover:scale-105">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-amber-100 to-yellow-100 rounded-xl flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="text-3xl font-bold text-slate-800">
                {jobs.filter(job => job.status === JobStatus.Pending || job.status === JobStatus.WaitingOnParts || job.status === JobStatus.AwaitingApproval).length}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-600 mb-1">Pending</h3>
              <div className="text-xs text-slate-500">Jobs waiting for parts or approval</div>
            </div>
          </div>          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-lg transition-all duration-300 transform hover:scale-105">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-100 to-green-100 rounded-xl flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div className="text-3xl font-bold text-slate-800">
                {jobs.filter(job => job.status === JobStatus.Completed).length}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-600 mb-1">Completed</h3>
              <div className="text-xs text-slate-500">Successfully finished jobs</div>
            </div>
          </div>          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-lg transition-all duration-300 transform hover:scale-105">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-red-100 to-rose-100 rounded-xl flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="text-3xl font-bold text-slate-800">
                {jobs.filter(job => isJobOverdue(job)).length}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-600 mb-1">Overdue</h3>
              <div className="text-xs text-slate-500">Jobs past their scheduled date</div>
            </div>
          </div>
        </div>
        {error && (
        <div className="mb-6 p-5 bg-gradient-to-r from-red-50 to-rose-50 text-red-800 rounded-xl border border-red-200 shadow-lg backdrop-blur-sm">
          <div className="flex items-center">
            <div className="bg-red-100 p-2 rounded-lg mr-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="font-semibold">{error}</span>
          </div>
        </div>
      )}{/* Enhanced Filter Tabs */}
      <div className="mb-6">
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-3 backdrop-blur-sm">          <div className="flex gap-2 px-2 flex-wrap">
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
                className={`py-3 px-5 text-sm font-semibold rounded-xl transition-all duration-300 flex items-center whitespace-nowrap ${
                  activeTab === status 
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg transform scale-105' 
                    : 'text-slate-600 hover:bg-gradient-to-r hover:from-slate-100 hover:to-slate-50 hover:text-slate-900 hover:shadow-md hover:scale-105'
                }`}
                onClick={() => handleTabChange(status)}
              >
                <span className={`w-2.5 h-2.5 rounded-full mr-2 ${getStatusDotColor(status)}`}></span>
                {status.replace(/([A-Z])/g, ' $1').trim()}
              </button>
            ))}
            
            <button
              className={`py-3 px-5 text-sm font-semibold rounded-xl transition-all duration-300 flex items-center whitespace-nowrap ${
                activeTab === 'All' 
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg transform scale-105' 
                  : 'text-slate-600 hover:bg-gradient-to-r hover:from-slate-100 hover:to-slate-50 hover:text-slate-900 hover:shadow-md hover:scale-105'
              }`}
              onClick={() => handleTabChange('All')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
              All Jobs
            </button>
          </div>
        </div>
      </div>      {/* Enhanced Search and Filters */}
      <div className="mb-6">
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-6 backdrop-blur-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-5">
              <label htmlFor="search-jobs" className="block text-sm font-semibold text-slate-700 mb-2">Search Jobs</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <Input
                  id="search-jobs"
                  placeholder="Search by name, client, email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 w-full bg-gradient-to-r from-slate-50 to-white shadow-sm border-slate-300 focus:border-blue-500 focus:ring-blue-500 rounded-xl text-slate-700 placeholder-slate-400"
                />
              </div>
            </div>
              <div className="md:col-span-7 flex flex-wrap items-end gap-4">
              <div className="flex-grow min-w-[200px]">
                <label htmlFor="job-filter" className="block text-sm font-semibold text-slate-700 mb-2">Quick Filters</label>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center bg-gradient-to-r from-slate-50 to-white px-4 py-3 rounded-xl border border-slate-300 shadow-sm hover:border-slate-400 hover:shadow-md transition-all duration-300">
                    <input
                      type="checkbox"
                      id="unpaid-filter"
                      checked={showUnpaidOnly}
                      onChange={() => setShowUnpaidOnly(!showUnpaidOnly)}
                      className="form-checkbox h-5 w-5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                    />
                    <label htmlFor="unpaid-filter" className="ml-3 text-sm font-medium text-slate-700 cursor-pointer">
                      Show unpaid jobs
                    </label>
                  </div>
                  
                  <div className="flex items-center bg-gradient-to-r from-slate-50 to-white px-4 py-3 rounded-xl border border-slate-300 shadow-sm hover:border-slate-400 hover:shadow-md transition-all duration-300">
                    <input
                      type="checkbox"
                      id="finished-jobs-filter"
                      checked={showFinishedJobs}
                      onChange={() => setShowFinishedJobs(!showFinishedJobs)}
                      className="form-checkbox h-5 w-5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                    />
                    <label htmlFor="finished-jobs-filter" className="ml-3 text-sm font-medium text-slate-700 cursor-pointer">
                      Show completed/cancelled jobs
                    </label>
                  </div>
                </div>
              </div>
                {/* Enhanced Column Filter Button */}
              <div className="relative" ref={columnFilterRef}>
                <Button
                  variant="secondary"
                  className="bg-gradient-to-r from-slate-50 to-white shadow-md border-slate-300 hover:bg-gradient-to-r hover:from-slate-100 hover:to-slate-50 hover:shadow-lg h-[48px] rounded-xl transition-all duration-300"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsColumnFilterOpen(!isColumnFilterOpen);
                  }}
                >
                  <span className="flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                    </svg>
                    <span className="font-medium text-slate-700">Customize Columns</span>
                  </span>
                </Button>                {/* Enhanced Column Filter Dropdown */}
                {isColumnFilterOpen && (
                  <div className="absolute right-0 mt-3 w-72 bg-white rounded-xl shadow-2xl z-10 p-6 border border-slate-200 backdrop-blur-sm">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-base font-bold text-slate-900">Customize Columns</h3>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="text-xs bg-gradient-to-r from-slate-100 to-slate-50 hover:from-slate-200 hover:to-slate-100 font-medium rounded-lg shadow-sm hover:shadow-md transition-all duration-200"
                        onClick={resetColumnVisibility}
                      >
                        Reset All
                      </Button>
                    </div>
                    <div className="text-sm text-slate-500 mb-4">
                      Choose which columns to display in the table.
                      {showSaveFeedback && (
                        <span className="ml-2 text-emerald-600 font-semibold animate-pulse">
                          ✓ Saved!
                        </span>
                      )}
                    </div>
                    <div className="max-h-64 overflow-y-auto pr-2">
                      {visibleColumns.map(column => (
                        <div key={column.id} className="py-2 border-b border-slate-100 last:border-b-0">
                          <label className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-slate-50 transition-colors duration-200">
                            <input
                              type="checkbox"
                              checked={column.selected}
                              onChange={() => toggleColumnVisibility(column.id)}
                              className="form-checkbox h-5 w-5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-slate-700">{column.header}</span>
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
      </div>      {/* Enhanced Jobs Display Section */}
      <div className="bg-white rounded-xl overflow-hidden mb-6 shadow-lg border border-slate-200">
        <div className="mb-4 flex justify-between items-center px-6 pt-6">
          <h2 className="text-xl font-bold text-slate-900 flex items-center">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center mr-3">
              {viewMode === 'table' ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 6h18m-9 8h9" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              )}
            </div>
            Jobs {viewMode === 'table' ? 'List' : 'Grid'}
            {filteredJobs.length > 0 && (
              <span className="ml-3 px-3 py-1 bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 text-sm font-bold rounded-full border border-blue-200 shadow-sm">
                {filteredJobs.length}
              </span>
            )}
          </h2>
          
          <div className="flex items-center">
            {!showFinishedJobs && activeTab === 'All' && (
              <div className="mr-4 px-4 py-2 bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-800 text-sm font-semibold rounded-xl border border-amber-200 flex items-center shadow-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Completed and cancelled jobs are hidden
              </div>
            )}
            {activeTab !== 'All' && (
              <div className="text-sm text-slate-600 px-3 py-1 bg-blue-50 rounded-lg">
                Filtered by: <span className="font-bold text-blue-700">{activeTab.replace(/([A-Z])/g, ' $1').trim()}</span>
              </div>
            )}
          </div>
        </div>
        
        {/* Conditional rendering based on view mode */}
        {viewMode === 'table' ? (
          <Table
            columns={columns}
            data={getCurrentJobs()}
            isLoading={isLoading}            onRowClick={(job) => {
              // Handle row click - navigate to job details
              history.push(`/jobs/${job.jobNumber}`);
            }}
          />
        ) : (
          <div className="p-6">
            {/* Grid View */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {getCurrentJobs().map((job) => renderJobCard(job))}
            </div>
          </div>      )}
      </div>{/* Enhanced Pagination */}
      {!isLoading && filteredJobs.length > 0 && (
        <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200 flex flex-col md:flex-row items-center justify-between backdrop-blur-sm">
          <div className="mb-4 md:mb-0 flex items-center">
            <div className="w-8 h-8 bg-gradient-to-br from-slate-100 to-slate-50 rounded-lg flex items-center justify-center mr-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2v2m-6 8V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
              </svg>
            </div>
            <span className="text-sm text-slate-700 font-semibold">
              Showing <span className="text-blue-600 font-bold">{(currentPage - 1) * itemsPerPage + 1}-{Math.min(currentPage * itemsPerPage, filteredJobs.length)}</span> of <span className="text-blue-600 font-bold">{filteredJobs.length}</span> jobs
            </span>
          </div>
          
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <label htmlFor="per-page-select" className="text-sm font-semibold text-slate-600">Per Page:</label>
              <select
                id="per-page-select"
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value) as PaginationOption)}
                className="form-select rounded-xl border-slate-300 py-2 px-3 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-gradient-to-r from-slate-50 to-white shadow-sm font-medium"
              >
                {paginationOptions.map(option => (
                  <option key={option} value={option}>
                    {option} rows
                  </option>
                ))}
              </select>
            </div>
              <div className="flex shadow-lg rounded-xl overflow-hidden">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-3 py-2 bg-gradient-to-r from-slate-50 to-white border border-slate-300 text-sm font-semibold text-slate-600 hover:from-slate-100 hover:to-slate-50 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M15.707 15.707a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 010 1.414zm-6 0a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 011.414 1.414L5.414 10l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                </svg>
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-gradient-to-r from-slate-50 to-white border border-slate-300 border-l-0 text-sm font-semibold text-slate-700 hover:from-slate-100 hover:to-slate-50 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center transition-all duration-300"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Prev
              </button>
              <div className="px-5 py-2 bg-gradient-to-r from-blue-600 to-blue-700 border border-blue-600 text-sm font-bold text-white">
                {currentPage}
              </div>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredJobs.length / itemsPerPage)))}
                disabled={currentPage >= Math.ceil(filteredJobs.length / itemsPerPage)}
                className="px-4 py-2 bg-gradient-to-r from-slate-50 to-white border border-slate-300 border-l-0 text-sm font-semibold text-slate-700 hover:from-slate-100 hover:to-slate-50 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center transition-all duration-300"
              >
                Next
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <button
                onClick={() => setCurrentPage(Math.ceil(filteredJobs.length / itemsPerPage))}
                disabled={currentPage >= Math.ceil(filteredJobs.length / itemsPerPage)}
                className="px-3 py-2 bg-gradient-to-r from-slate-50 to-white border border-slate-300 border-l-0 text-sm font-semibold text-slate-600 hover:from-slate-100 hover:to-slate-50 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10.293 15.707a1 1 0 010-1.414L14.586 10l-4.293-4.293a1 1 0 111.414-1.414l5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  <path fillRule="evenodd" d="M4.293 15.707a1 1 0 010-1.414L8.586 10 4.293-4.293a1 1 0 011.414 1.414l-5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}      {/* Enhanced Empty State - Only show in grid view to prevent duplicate empty states */}
      {!isLoading && filteredJobs.length === 0 && viewMode === 'grid' && (
        <div className="text-center py-16 px-6 bg-white rounded-xl shadow-lg border border-slate-200 backdrop-blur-sm">
          <div className="bg-gradient-to-br from-slate-100 to-slate-50 rounded-full h-24 w-24 flex items-center justify-center mx-auto mb-6 shadow-lg">
            <svg className="h-12 w-12 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h3 className="mt-3 text-2xl font-bold text-slate-900">No jobs found</h3>
          <p className="mt-4 text-base text-slate-600 max-w-lg mx-auto leading-relaxed">
            {activeTab !== 'All' 
              ? `No jobs with status "${activeTab.replace(/([A-Z])/g, ' $1').trim()}" were found.` 
              : searchTerm 
                ? `No jobs matching "${searchTerm}" were found. Try using different search terms.` 
                : showUnpaidOnly 
                  ? 'There are no unpaid jobs in the system currently.' 
                  : !showFinishedJobs 
                    ? 'No active jobs found. Completed and cancelled jobs are hidden by default. Check "Show completed/cancelled jobs" to see them.'
                    : 'You haven\'t created any jobs yet. Get started by creating your first job.'}
          </p>
          <div className="mt-8">
            <Button 
              onClick={() => history.push('/jobs/new')}
              className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 px-6 py-3 text-base font-semibold"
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
      )}      {/* Enhanced Create Job Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-8 w-full max-w-4xl shadow-2xl border border-slate-200 transform transition-all duration-300">
            <div className="flex justify-between items-center mb-8 border-b border-slate-200 pb-6">
              <div className="flex items-center">
                <div className="bg-gradient-to-br from-blue-100 to-indigo-100 p-3 rounded-xl mr-4 shadow-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-slate-900">Create New Job</h2>
              </div>
              <button 
                className="text-slate-500 hover:text-slate-700 hover:bg-slate-100 p-2 rounded-xl transition-all duration-200"
                onClick={() => setIsCreateModalOpen(false)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {/* Enhanced Placeholder Content */}
            <div className="py-16 text-center">
              <div className="bg-gradient-to-br from-slate-100 to-slate-50 rounded-full h-20 w-20 flex items-center justify-center mx-auto mb-6 shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Job Creation Form</h3>
              <p className="text-slate-600">The job creation form would be implemented here with all necessary fields and validations.</p>
            </div>
            
            <div className="flex justify-end mt-8 space-x-4 border-t border-slate-200 pt-6">
              <Button 
                variant="secondary" 
                onClick={() => setIsCreateModalOpen(false)}
                className="bg-gradient-to-r from-slate-100 to-slate-50 hover:from-slate-200 hover:to-slate-100 shadow-md hover:shadow-lg transition-all duration-300 px-6"
              >
                Cancel
              </Button>
              <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 px-6">
                Create Job
              </Button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default JobsPage;
