import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Card, Button, Table } from '../components';
import { api, invoiceAPI, getStatusText } from '../utils/apiConfig';
import { Input } from '../components/Input';
import { PaymentStatus } from '../types';

// Date filter options
enum DateFilter {
  AllTime = 'All time',
  Today = 'Today',
  ThisWeek = 'This week',
  ThisMonth = 'This month',
  LastMonth = 'Last month',
  Custom = 'Custom range'
}

interface Invoice {
  id: number;
  total: number;
  balance: number;
  status: PaymentStatus;
  issuedAt: string;
  sentAt?: string;
  subtotal?: number;
  tax?: number;
  client: {
    id: number;
    name: string;
    email?: string;
  };
  job?: {
    id: number;
    title: string;
    jobReference?: string;
  };
  items?: {
    id: number;
    name: string;
    quantity: number;
    price: number;
  }[];
}

// Enhanced status color mappings for modern UI badges
const statusColors: Record<PaymentStatus, string> = {
  'Paid': 'bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 border border-emerald-200 shadow-sm',
  'Pending': 'bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-700 border border-amber-200 shadow-sm',
  'Overdue': 'bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border border-red-200 shadow-sm',
  'Cancelled': 'bg-gradient-to-r from-slate-50 to-gray-50 text-slate-600 border border-slate-200 shadow-sm'
};

// Status icons for enhanced visual feedback
const statusIcons: Record<PaymentStatus, string> = {
  'Paid': '✅',
  'Pending': '⏳',
  'Overdue': '🔴',
  'Cancelled': '❌'
};

// Pagination options
type PaginationOption = 10 | 25 | 50;
const paginationOptions: PaginationOption[] = [10, 25, 50];

const InvoicesPage: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeStatus, setActiveStatus] = useState<PaymentStatus | 'All'>('All');
  const [activeDateFilter, setActiveDateFilter] = useState<DateFilter>(DateFilter.AllTime);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<PaginationOption>(10);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedInvoices, setSelectedInvoices] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [isActionsOpen, setIsActionsOpen] = useState(false);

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

  // Effect to reload invoices when component regains focus
  React.useEffect(() => {
    const handleFocus = () => {
      console.log('Window regained focus, reloading invoices');
      loadInvoices();
    };

    // Add event listener for focus
    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Fetch invoices on component mount
  useEffect(() => {
    loadInvoices();
  }, []);

  // Apply filters when invoices, activeStatus, activeDateFilter, or searchTerm changes
  useEffect(() => {
    if (Array.isArray(invoices)) {
      applyFilters();
    }
  }, [invoices, activeStatus, activeDateFilter, searchTerm]);

  // Reset selected invoices when filtered invoices change
  useEffect(() => {
    setSelectedInvoices([]);
    setSelectAll(false);
  }, [filteredInvoices]);
  // Load invoices from API with proper error handling
  const loadInvoices = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await invoiceAPI.getAll();
      
      // Process response data
      let invoiceData: Invoice[] = [];
      if (Array.isArray(response?.data)) {
        invoiceData = response.data;
      } else if (response?.data?.data && Array.isArray(response.data.data)) {
        invoiceData = response.data.data;
      } else if (response?.data?.invoices && Array.isArray(response.data.invoices)) {
        invoiceData = response.data.invoices;
      } else {
        throw new Error('Invalid response format');
      }

      // Process invoices to ensure consistent data
      const processedInvoices = invoiceData.map((invoice: Invoice) => ({
        ...invoice,
        // Derive any missing values
        subtotal: invoice.subtotal ?? (invoice.total * 0.9),
        tax: invoice.tax ?? (invoice.total * 0.1),
        // Make sure status is valid
        status: invoice.status || getStatusText(invoice.balance, invoice.total)
      }));

      setInvoices(processedInvoices);
      setFilteredInvoices(processedInvoices);
      setError(null);
    } catch (err) {
      console.error('Error loading invoices:', err);
      setError('Failed to load invoices. Please refresh the page or try again later.');
      
      // Only show mock data in development
      if (import.meta.env.DEV) {
        console.warn('Using mock data in development');
        // Use the mock data defined earlier in the file
        const mockData = [
          {
            id: 1001,
            total: 1250.00,
            balance: 1250.00,
            subtotal: 1190.48,
            tax: 59.52,
            status: 'Pending',
            issuedAt: new Date('2025-05-01').toISOString(),
            client: {
              id: 1,
              name: 'Acme Corporation',
              email: 'billing@acme.com'
            },
            job: {
              id: 101,
              title: 'Office Renovation'
            },
            items: [
              { id: 1, name: 'Consultation', quantity: 2, price: 95.24 },
              { id: 2, name: 'Design Work', quantity: 10, price: 100.00 }
            ]
          }
        ] as Invoice[];
        setInvoices(mockData);
        setFilteredInvoices(mockData);
      } else {
        setInvoices([]);
        setFilteredInvoices([]);
      }
    } finally {
      setLoading(false);
    }
  };

  // Determine invoice status based on balance and dates
  const determineStatus = (invoice: Invoice): PaymentStatus => {
    if (invoice.balance === 0) return 'Paid';
    
    // Check if invoice is overdue (issued more than 30 days ago)
    const issuedDate = new Date(invoice.issuedAt);
    const currentDate = new Date();
    const daysDifference = Math.floor((currentDate.getTime() - issuedDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysDifference > 30) return 'Overdue';
    
    return 'Pending';
  };

  // Apply filters to invoices
  const applyFilters = () => {
    if (!Array.isArray(invoices)) {
      setFilteredInvoices([]);
      return;
    }
    
    let result = [...invoices];
    
    // Filter by status
    if (activeStatus !== 'All') {
      result = result.filter(invoice => invoice.status === activeStatus);
    }
    
    // Filter by date
    if (activeDateFilter !== DateFilter.AllTime) {
      const currentDate = new Date();
      const startDate = new Date();
      
      switch (activeDateFilter) {
        case DateFilter.Today:
          startDate.setHours(0, 0, 0, 0);
          break;
        case DateFilter.ThisWeek:
          startDate.setDate(currentDate.getDate() - currentDate.getDay());
          startDate.setHours(0, 0, 0, 0);
          break;
        case DateFilter.ThisMonth:
          startDate.setDate(1);
          startDate.setHours(0, 0, 0, 0);
          break;
        case DateFilter.LastMonth:
          startDate.setMonth(currentDate.getMonth() - 1);
          startDate.setDate(1);
          startDate.setHours(0, 0, 0, 0);
          const endLastMonth = new Date(currentDate);
          endLastMonth.setDate(0);
          endLastMonth.setHours(23, 59, 59, 999);
          break;
        default:
          // Custom range would require date picker UI elements
          break;
      }
      
      result = result.filter(invoice => {
        const invoiceDate = new Date(invoice.issuedAt);
        return invoiceDate >= startDate && invoiceDate <= currentDate;
      });
    }
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(invoice => 
        `INV-${invoice.id}`.toLowerCase().includes(term) ||
        (invoice.client?.name || '').toLowerCase().includes(term) ||
        (invoice.client?.email || '').toLowerCase().includes(term) ||
        (invoice.job?.title || '').toLowerCase().includes(term) ||
        formatJobReference(invoice.job).toLowerCase().includes(term) ||
        String(invoice.total).includes(term) ||
        String(invoice.balance).includes(term)
      );
    }
    
    setFilteredInvoices(result);
    setCurrentPage(1); // Reset to first page when filters change
  };

  // Format job reference
  const formatJobReference = (job?: Invoice['job']): string => {
    if (!job) return 'N/A';
    return job.jobReference || `JOB-${job.id}`;
  };

  // Format invoice ID as a code (e.g., INV-2500)
  const formatInvoiceId = (id: number): string => {
    return `INV-${id.toString().padStart(4, '0')}`;
  };
  
  // Calculate summary statistics
  const calculateSummary = () => {
    const totalDue = invoices.reduce((sum, invoice) => sum + invoice.balance, 0);
    const totalOverdue = invoices
      .filter(invoice => invoice.status === 'Overdue')
      .reduce((sum, invoice) => sum + invoice.balance, 0);
    const pendingCount = invoices.filter(invoice => invoice.status === 'Pending').length;
    
    // Jobs that need invoices - for this we'd need to get jobs without invoices
    // This would typically require a separate API call, but for now we can mock it
    const jobsNeedingInvoices = 3; // Mock value
    
    return {
      totalDue,
      totalOverdue,
      pendingCount,
      jobsNeedingInvoices
    };
  };
  
  // Get current page of invoices
  const getCurrentInvoices = (): Invoice[] => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return filteredInvoices.slice(indexOfFirstItem, indexOfLastItem);
  };
  
  // Format date in a more readable format
  const formatDate = (dateString: string) => {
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
  
  // Format currency for display
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };
  
  // Handle form submission for creating a new invoice
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Form submission logic would go here
    setIsModalOpen(false);
  };
  
  // Toggle invoice selection
  const toggleInvoiceSelection = (invoiceId: number) => {
    setSelectedInvoices(prev => {
      if (prev.includes(invoiceId)) {
        return prev.filter(id => id !== invoiceId);
      } else {
        return [...prev, invoiceId];
      }
    });
  };

  // Toggle select all invoices on current page
  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedInvoices([]);
    } else {
      const currentInvoiceIds = getCurrentInvoices().map(invoice => invoice.id);
      setSelectedInvoices(currentInvoiceIds);
    }
    setSelectAll(!selectAll);
  };
    // Delete invoice
  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this invoice?')) {
      return;
    }

    try {
      // Check if this is a mock invoice (ID >= 1001)
      if (id >= 1001) {
        // For mock data, just remove from local state
        console.log('Deleting mock invoice:', id);
        setInvoices(invoices.filter(invoice => invoice.id !== id));
        setError(null);
        return;
      }
      
      // For real invoices, call the API
      await invoiceAPI.delete(id);
      setInvoices(invoices.filter(invoice => invoice.id !== id));
      setError(null);
    } catch (err) {
      setError('Failed to delete invoice. Please try again.');
      console.error('Error deleting invoice:', err);
    }
  };
    // Bulk actions for selected invoices
  const handleSendInvoices = async () => {
    try {
      // Separate mock invoices from real invoices
      const mockInvoices = selectedInvoices.filter(id => id >= 1001);
      const realInvoices = selectedInvoices.filter(id => id < 1001);
      
      // Handle mock invoices (just update local state)
      if (mockInvoices.length > 0) {
        console.log('Mock invoices would be sent:', mockInvoices);
        setInvoices(prev => prev.map(invoice => 
          mockInvoices.includes(invoice.id) 
            ? { ...invoice, status: 'Pending' as PaymentStatus, sentAt: new Date().toISOString() }
            : invoice
        ));
      }
      
      // Handle real invoices via API
      if (realInvoices.length > 0) {
        await Promise.all(
          realInvoices.map(invoiceId => 
            api.post(`/invoices/${invoiceId}/send`)
          )
        );
        loadInvoices(); // Refresh invoice list for real invoices
      }
      
      setSelectedInvoices([]);
      setSelectAll(false);
    } catch (err) {
      setError('Failed to send invoices. Please try again.');
      console.error('Error sending invoices:', err);
    }
  };
  const handleSendReminders = async () => {
    try {
      // Separate mock invoices from real invoices
      const mockInvoices = selectedInvoices.filter(id => id >= 1001);
      const realInvoices = selectedInvoices.filter(id => id < 1001);
      
      // Handle mock invoices (just log for now)
      if (mockInvoices.length > 0) {
        console.log('Mock invoice reminders would be sent:', mockInvoices);
      }
      
      // Handle real invoices via API
      if (realInvoices.length > 0) {
        await Promise.all(
          realInvoices.map(invoiceId => 
            api.post(`/invoices/${invoiceId}/remind`)
          )
        );
        loadInvoices(); // Refresh invoice list for real invoices
      }
      
      setSelectedInvoices([]);
      setSelectAll(false);
    } catch (err) {
      setError('Failed to send reminders. Please try again.');
      console.error('Error sending reminders:', err);
    }
  };
  const handleMarkAsPaid = async () => {
    try {
      // Separate mock invoices from real invoices
      const mockInvoices = selectedInvoices.filter(id => id >= 1001);
      const realInvoices = selectedInvoices.filter(id => id < 1001);
      
      // Handle mock invoices (update local state)
      if (mockInvoices.length > 0) {
        console.log('Mock invoices would be marked as paid:', mockInvoices);
        setInvoices(prev => prev.map(invoice => 
          mockInvoices.includes(invoice.id) 
            ? { ...invoice, status: 'Paid' as PaymentStatus, balance: 0 }
            : invoice
        ));
      }
      
      // Handle real invoices via API
      if (realInvoices.length > 0) {
        await Promise.all(
          realInvoices.map(invoiceId => 
            api.patch(`/invoices/${invoiceId}`, { 
              balance: 0,
              status: 'Paid'
            })
          )
        );
        loadInvoices(); // Refresh invoice list for real invoices
      }
      
      setSelectedInvoices([]);
      setSelectAll(false);
    } catch (err) {
      setError('Failed to mark invoices as paid. Please try again.');
      console.error('Error marking invoices as paid:', err);
    }
  };

  // Export invoices to CSV
  const exportToCSV = () => {
    // Define CSV headers
    const headers = [
      'Invoice ID',
      'Client',
      'Email',
      'Issued Date',
      'Subtotal',
      'Tax',
      'Total',
      'Balance',
      'Status',
      'Job'
    ];
    
    // Create CSV content
    let csvContent = headers.join(',') + '\n';
    
    filteredInvoices.forEach(invoice => {
      const row = [
        formatInvoiceId(invoice.id),
        `"${invoice.client?.name || ''}"`, // Wrap in quotes to handle commas
        `"${invoice.client?.email || ''}"`,
        invoice.issuedAt,
        invoice.subtotal?.toString() || '0',
        invoice.tax?.toString() || '0',
        invoice.total.toString(),
        invoice.balance.toString(),
        invoice.status,
        formatJobReference(invoice.job)
      ];
      csvContent += row.join(',') + '\n';
    });
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `invoices_export_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Summary data
  const summary = calculateSummary();
  // Column definitions for the enhanced table
  const columns = [
    { 
      header: "Invoice #",
      accessor: (invoice: Invoice) => (
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={selectedInvoices.includes(invoice.id)}
            onChange={(e) => {
              e.stopPropagation();
              toggleInvoiceSelection(invoice.id);
            }}
            className="form-checkbox h-4 w-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 mr-3 transition-colors duration-200"
          />
          <Link 
            to={`/invoices/${invoice.id}`}
            className="font-semibold text-blue-600 hover:text-blue-800 transition-colors duration-200 text-sm"
            onClick={(e) => e.stopPropagation()}
          >
            {formatInvoiceId(invoice.id)}
          </Link>
        </div>
      )
    },
    { 
      header: 'Client', 
      accessor: (invoice: Invoice) => (
        <div>
          <Link 
            to={`/clients/${invoice.client.id}`}
            className="font-medium text-slate-900 hover:text-blue-600 transition-colors duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {invoice.client?.name || 'N/A'}
          </Link>
          {invoice.client?.email && (
            <div className="text-sm text-slate-500 truncate max-w-xs mt-1">{invoice.client.email}</div>
          )}
        </div>
      )
    },
    { 
      header: 'Created', 
      accessor: (invoice: Invoice) => (
        <div className="text-sm font-medium text-slate-700">{formatDate(invoice.issuedAt)}</div>
      )
    },
    { 
      header: 'Subtotal', 
      accessor: (invoice: Invoice) => (
        <div className="text-right font-semibold text-slate-900">{formatCurrency(invoice.subtotal || 0)}</div>
      )
    },
    { 
      header: 'Tax', 
      accessor: (invoice: Invoice) => (
        <div className="text-right font-medium text-slate-600">{formatCurrency(invoice.tax || 0)}</div>
      )
    },
    { 
      header: 'Total', 
      accessor: (invoice: Invoice) => (
        <div className="text-right font-bold text-lg text-slate-900">{formatCurrency(invoice.total)}</div>
      )
    },    { 
      header: 'Due', 
      accessor: (invoice: Invoice) => (
        <div className="text-right">
          {invoice.balance <= 0 ? (
            <span className="font-bold text-green-600">Paid</span>
          ) : (
            <>
              <span className="font-bold text-red-600">{formatCurrency(invoice.balance)}</span>
              <div className="text-xs text-red-500 mt-1">Outstanding</div>
            </>
          )}
        </div>
      )
    },
    { 
      header: 'Status', 
      accessor: (invoice: Invoice) => (
        <div>
          <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold ${statusColors[invoice.status]}`}>
            <span className="mr-1.5">{statusIcons[invoice.status]}</span>
            {invoice.status}
          </span>
          {invoice.sentAt && (invoice.status === 'Paid' || invoice.status === 'Pending') && (
            <div className="text-xs text-slate-500 mt-2 flex items-center">
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
              Sent: {formatDate(invoice.sentAt)}
            </div>
          )}
        </div>
      )
    },
    { 
      header: 'Job', 
      accessor: (invoice: Invoice) => (
        <div>
          {invoice.job ? (
            <Link 
              to={`/jobs/${invoice.job.id}`} 
              className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium transition-colors duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m8 0H8m8 0v2a2 2 0 01-2 2H10a2 2 0 01-2-2V6" />
              </svg>
              {formatJobReference(invoice.job)}
            </Link>
          ) : (
            <span className="inline-flex items-center text-slate-400 text-sm">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
              No job
            </span>
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      accessor: (invoice: Invoice) => (
        <div className="flex items-center gap-2">
          <Button
            onClick={(e) => {
              e.stopPropagation();
              window.location.href = `/invoices/${invoice.id}/edit`;
            }}
            variant="secondary"
            size="sm"
            className="bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 shadow-sm"
          >
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit
          </Button>
          <Button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(invoice.id);
            }}
            variant="danger"
            size="sm"
            className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100 shadow-sm"
          >
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Delete
          </Button>
        </div>
      )
    }
  ];  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="p-6">
        {/* Enhanced Header Section */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center space-x-4">
            <div className="h-12 w-12 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                Invoices
              </h1>
              <p className="mt-1 text-slate-600">
                Manage your invoices and track payments with ease
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-3 mt-6 lg:mt-0">
            {selectedInvoices.length > 0 && (
              <div className="relative" ref={actionsDropdownRef}>
                <Button 
                  variant="secondary"
                  onClick={() => setIsActionsOpen(!isActionsOpen)}
                  className="bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100 shadow-sm"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Actions ({selectedInvoices.length})
                </Button>
                
                {isActionsOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl z-20 py-2 border border-slate-200 backdrop-blur-sm">
                    <button
                      className="flex items-center w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-150"
                      onClick={() => {
                        handleSendInvoices();
                        setIsActionsOpen(false);
                      }}
                    >
                      <svg className="w-4 h-4 mr-3 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                      Send Invoice
                    </button>
                    <button
                      className="flex items-center w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-150"
                      onClick={() => {
                        handleSendReminders();
                        setIsActionsOpen(false);
                      }}
                    >
                      <svg className="w-4 h-4 mr-3 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Send Reminder
                    </button>
                    <button
                      className="flex items-center w-full text-left px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors duration-150"
                      onClick={() => {
                        handleMarkAsPaid();
                        setIsActionsOpen(false);
                      }}
                    >
                      <svg className="w-4 h-4 mr-3 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Mark as Paid
                    </button>
                  </div>
                )}
              </div>
            )}
            
            <Button 
              variant="secondary"
              onClick={exportToCSV}
              className="bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 shadow-sm"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export CSV
            </Button>
          </div>
        </div>      
      {/* Enhanced Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl shadow-sm border border-red-200 p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-red-600 uppercase tracking-wide">Total Due</h3>
              <p className="text-3xl font-bold text-red-700 mt-2">{formatCurrency(summary.totalDue)}</p>
            </div>
            <div className="h-12 w-12 bg-red-200 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl shadow-sm border border-orange-200 p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-orange-600 uppercase tracking-wide">Total Overdue</h3>
              <p className="text-3xl font-bold text-orange-700 mt-2">{formatCurrency(summary.totalOverdue)}</p>
            </div>
            <div className="h-12 w-12 bg-orange-200 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl shadow-sm border border-blue-200 p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-blue-600 uppercase tracking-wide">Pending Invoices</h3>
              <p className="text-3xl font-bold text-blue-700 mt-2">{summary.pendingCount}</p>
            </div>
            <div className="h-12 w-12 bg-blue-200 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl shadow-sm border border-emerald-200 p-6 hover:shadow-md transition-shadow duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-emerald-600 uppercase tracking-wide">Jobs Need Invoices</h3>
              <p className="text-3xl font-bold text-emerald-700 mt-2">{summary.jobsNeedingInvoices}</p>
            </div>
            <div className="h-12 w-12 bg-emerald-200 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
          </div>
        </div>
      </div>      {error && (
        <div className="mb-6 p-4 bg-gradient-to-r from-red-50 to-red-100 border border-red-200 text-red-700 rounded-2xl shadow-sm">
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        </div>
      )}
      
      {/* Enhanced Filters */}
      <div className="mb-8 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="flex flex-col lg:flex-row gap-6 items-center">
          <div className="flex-grow w-full lg:w-auto">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <Input
                placeholder="Search invoices, clients, or jobs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-3 w-full border-slate-300 rounded-xl focus:border-blue-500 focus:ring-blue-500 bg-slate-50 hover:bg-white transition-colors duration-200"
              />
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
            <div className="relative">
              <select
                className="appearance-none bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:bg-white transition-colors duration-200 min-w-[140px]"
                value={activeStatus}
                onChange={(e) => setActiveStatus(e.target.value as PaymentStatus | 'All')}
              >
                <option value="All">All Statuses</option>
                <option value="Paid">✅ Paid</option>
                <option value="Pending">⏳ Pending</option>
                <option value="Overdue">🔴 Overdue</option>
                <option value="Cancelled">❌ Cancelled</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
            
            <div className="relative">
              <select
                className="appearance-none bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:bg-white transition-colors duration-200 min-w-[140px]"
                value={activeDateFilter}
                onChange={(e) => setActiveDateFilter(e.target.value as DateFilter)}
              >
                {Object.values(DateFilter).map(filter => (
                  <option key={filter} value={filter}>{filter}</option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>      
      {/* Enhanced Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
              <svg className="animate-spin w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
            <p className="text-slate-600 font-medium">Loading invoices...</p>
            <p className="text-sm text-slate-400 mt-1">Please wait while we fetch your data</p>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-100 rounded-full mb-6">
              <svg className="w-10 h-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">No invoices found</h3>
            <p className="text-slate-500 mb-8 max-w-md mx-auto">
              {searchTerm || activeStatus !== 'All' || activeDateFilter !== DateFilter.AllTime
                ? 'Try adjusting your search filters to find what you\'re looking for'
                : 'Start by creating your first invoice to track payments and manage your business'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table
              columns={columns}
              data={getCurrentInvoices()}
              onRowClick={(invoice) => {
                window.location.href = `/invoices/${invoice.id}`;
              }}
              isLoading={loading}
            />
          </div>
        )}
      </div>      
      {/* Enhanced Pagination */}
      {!loading && filteredInvoices.length > 0 && (
        <div className="mt-6 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="text-sm text-slate-600">
              <span className="font-medium">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredInvoices.length)}
              </span>
              <span className="text-slate-400 mx-1">of</span>
              <span className="font-medium text-slate-900">{filteredInvoices.length}</span>
              <span className="text-slate-400 ml-1">invoices</span>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-600">Show:</span>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value) as PaginationOption)}
                  className="appearance-none bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:bg-white transition-colors duration-200"
                >
                  {paginationOptions.map(option => (
                    <option key={option} value={option}>
                      {option} per page
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="flex items-center bg-slate-50 rounded-lg border border-slate-300 overflow-hidden">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Previous
                </button>
                
                <div className="px-4 py-2 text-sm font-medium text-slate-900 bg-white border-x border-slate-300">
                  Page {currentPage} of {Math.ceil(filteredInvoices.length / itemsPerPage)}
                </div>
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredInvoices.length / itemsPerPage)))}
                  disabled={currentPage >= Math.ceil(filteredInvoices.length / itemsPerPage)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center gap-1"
                >
                  Next
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>      )}      
      {/* Enhanced Create Invoice Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-blue-50 to-indigo-50 px-8 py-6 border-b border-slate-200 rounded-t-2xl">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Create New Invoice</h2>
                    <p className="text-sm text-slate-600 mt-1">Generate a professional invoice for your client</p>
                  </div>
                </div>
                <button 
                  className="text-slate-400 hover:text-slate-600 transition-colors duration-200 p-2 hover:bg-slate-100 rounded-xl"
                  onClick={() => setIsModalOpen(false)}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">
                    Client <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      name="clientId"
                      required
                      className="w-full appearance-none bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:bg-white transition-colors duration-200"
                    >
                      <option value="">Select a client</option>
                      {/* Client options would be dynamically loaded here */}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">
                    Related Job <span className="text-slate-400">(optional)</span>
                  </label>
                  <div className="relative">
                    <select
                      name="jobId"
                      className="w-full appearance-none bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:bg-white transition-colors duration-200"
                    >
                      <option value="">None</option>
                      {/* Job options would be dynamically loaded here */}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none">
                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">
                    Subtotal <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-slate-500 text-lg">$</span>
                    </div>
                    <Input
                      type="number"
                      name="subtotal"
                      required
                      placeholder="0.00"
                      className="pl-8"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">
                    Tax Amount <span className="text-slate-400">(optional)</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-slate-500 text-lg">$</span>
                    </div>
                    <Input
                      type="number"
                      name="tax"
                      placeholder="0.00"
                      className="pl-8"
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>
              </div>
              
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                <div className="flex items-center text-blue-700">
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm font-medium">
                    The invoice will be automatically numbered and dated. You can add line items and customize details after creation.
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end space-x-4 pt-6 border-t border-slate-200">
                <Button 
                  variant="secondary" 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  className="px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Create Invoice
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default InvoicesPage;
