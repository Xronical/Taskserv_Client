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

// Status color mappings for UI badges
const statusColors: Record<PaymentStatus, string> = {
  'Paid': 'bg-green-100 text-green-800',
  'Pending': 'bg-yellow-100 text-yellow-800',
  'Overdue': 'bg-red-100 text-red-800',
  'Cancelled': 'bg-gray-100 text-gray-800'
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

  // Column definitions for the table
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
            className="form-checkbox h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 mr-2"
          />
          <Link 
            to={`/invoices/${invoice.id}`}
            className="font-medium text-blue-600 hover:text-blue-800"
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
            className="font-medium text-gray-900 hover:text-gray-600"
            onClick={(e) => e.stopPropagation()}
          >
            {invoice.client?.name || 'N/A'}
          </Link>
          {invoice.client?.email && (
            <div className="text-sm text-gray-500 truncate max-w-xs">{invoice.client.email}</div>
          )}
        </div>
      )
    },
    { 
      header: 'Created', 
      accessor: (invoice: Invoice) => (
        <div className="text-sm">{formatDate(invoice.issuedAt)}</div>
      )
    },
    { 
      header: 'Subtotal', 
      accessor: (invoice: Invoice) => (
        <div className="text-right font-medium">{formatCurrency(invoice.subtotal || 0)}</div>
      )
    },
    { 
      header: 'Tax', 
      accessor: (invoice: Invoice) => (
        <div className="text-right">{formatCurrency(invoice.tax || 0)}</div>
      )
    },
    { 
      header: 'Total', 
      accessor: (invoice: Invoice) => (
        <div className="text-right font-medium">{formatCurrency(invoice.total)}</div>
      )
    },
    { 
      header: 'Due', 
      accessor: (invoice: Invoice) => (
        <div className="text-right font-medium text-red-600">{formatCurrency(invoice.balance)}</div>
      )
    },
    { 
      header: 'Status', 
      accessor: (invoice: Invoice) => (
        <div>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[invoice.status]}`}>
            {invoice.status}
          </span>
          {invoice.sentAt && (invoice.status === 'Paid' || invoice.status === 'Pending') && (
            <div className="text-xs text-gray-500 mt-1">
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
              className="text-blue-600 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {formatJobReference(invoice.job)}
            </Link>
          ) : (
            <span className="text-gray-500">No job</span>
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      accessor: (invoice: Invoice) => (
        <div className="flex space-x-2">
          <Button
            onClick={(e) => {
              e.stopPropagation();
              window.location.href = `/invoices/${invoice.id}/edit`;
            }}
            variant="secondary"
            size="sm"
          >
            Edit
          </Button>
          <Button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(invoice.id);
            }}
            variant="danger"
            size="sm"
          >
            Delete
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your invoices and payments
          </p>
        </div>
        <div className="flex flex-wrap gap-2 mt-4 md:mt-0">
          {selectedInvoices.length > 0 && (
            <div className="relative" ref={actionsDropdownRef}>
              <Button 
                variant="secondary"
                onClick={() => setIsActionsOpen(!isActionsOpen)}
              >
                Actions ({selectedInvoices.length})
              </Button>
              
              {isActionsOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 py-1 border border-gray-200">
                  <button
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => {
                      handleSendInvoices();
                      setIsActionsOpen(false);
                    }}
                  >
                    Send Invoice
                  </button>
                  <button
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => {
                      handleSendReminders();
                      setIsActionsOpen(false);
                    }}
                  >
                    Send Reminder
                  </button>
                  <button
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => {
                      handleMarkAsPaid();
                      setIsActionsOpen(false);
                    }}
                  >
                    Mark as Paid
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
          
          <Button
            onClick={() => setIsModalOpen(true)}
          >
            <div className="flex items-center">
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              New Invoice
            </div>
          </Button>
        </div>
      </div>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-500">Total Due</h3>
          <p className="text-2xl font-bold text-red-600 mt-1">{formatCurrency(summary.totalDue)}</p>
        </div>
        
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-500">Total Overdue</h3>
          <p className="text-2xl font-bold text-red-700 mt-1">{formatCurrency(summary.totalOverdue)}</p>
        </div>
        
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-500">Pending Invoices</h3>
          <p className="text-2xl font-bold text-blue-600 mt-1">{summary.pendingCount}</p>
        </div>
        
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-500">Jobs Need Invoices</h3>
          <p className="text-2xl font-bold text-orange-500 mt-1">{summary.jobsNeedingInvoices}</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-600 rounded-md">
          {error}
        </div>
      )}
      
      {/* Filters */}
      <div className="mb-6 bg-white rounded-lg shadow p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-grow">
            <Input
              placeholder="Search invoices..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </div>
          
          <div className="flex flex-col md:flex-row gap-2 md:gap-4">
            <select
              className="form-select rounded-md border-gray-300 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              value={activeStatus}
              onChange={(e) => setActiveStatus(e.target.value as PaymentStatus | 'All')}
            >
              <option value="All">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Overdue">Overdue</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            
            <select
              className="form-select rounded-md border-gray-300 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              value={activeDateFilter}
              onChange={(e) => setActiveDateFilter(e.target.value as DateFilter)}
            >
              {Object.values(DateFilter).map(filter => (
                <option key={filter} value={filter}>{filter}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      
      {/* Table */}
      <Card>
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading invoices...</div>
        ) : filteredInvoices.length === 0 ? (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No invoices found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || activeStatus !== 'All' || activeDateFilter !== DateFilter.AllTime
                ? 'Try adjusting your search or filters'
                : 'Get started by creating a new invoice'}
            </p>
            <div className="mt-6">
              <Button
                onClick={() => setIsModalOpen(true)}
              >
                Create Invoice
              </Button>
            </div>
          </div>
        ) : (
          <Table
            columns={columns}
            data={getCurrentInvoices()}
            onRowClick={(invoice) => {
              // Navigate to invoice details page
              window.location.href = `/invoices/${invoice.id}`;
            }}
            isLoading={loading}
          />
        )}
      </Card>
      
      {/* Pagination */}
      {!loading && filteredInvoices.length > 0 && (
        <div className="mt-4 flex flex-col md:flex-row items-center justify-between">
          <div className="mb-4 md:mb-0">
            <span className="text-sm text-gray-700">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredInvoices.length)} of {filteredInvoices.length} invoices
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
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredInvoices.length / itemsPerPage)))}
                disabled={currentPage >= Math.ceil(filteredInvoices.length / itemsPerPage)}
                className="px-3 py-1 rounded-r-md border border-gray-300 border-l-0 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Create Invoice Modal (simplified for now) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Create New Invoice</h2>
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
                  Client*
                </label>
                <select
                  name="clientId"
                  required
                  className="w-full form-select rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select a client</option>
                  {/* Client options would be dynamically loaded here */}
                </select>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Related Job (optional)
                </label>
                <select
                  name="jobId"
                  className="w-full form-select rounded-md border-gray-300 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">None</option>
                  {/* Job options would be dynamically loaded here */}
                </select>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subtotal*
                </label>
                <Input
                  type="number"
                  name="subtotal"
                  required
                  placeholder="Enter subtotal amount"
                  className="w-full"
                  min="0"
                  step="0.01"
                />
              </div>
                <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tax
                </label>
                <Input
                  type="number"
                  name="tax"
                  placeholder="Enter tax amount"
                  className="w-full"
                  min="0"
                  step="0.01"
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
                  Create Invoice
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoicesPage;
