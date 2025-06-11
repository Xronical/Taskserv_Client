import React, { useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import { Card, Button, Input, Table, LoadingSpinner } from '../components';
import { toast } from 'react-toastify';
import { api } from '../utils/apiConfig';
import { formatCurrency, formatDate } from '../utils/formatters';

interface Invoice {
  id: number;
  invoiceNumber: string;
  total: number;
  balance: number;
  status: string;
  issuedAt: string;
  dueDate?: string;
  client: {
    id: number;
    name: string;
  };
  job?: {
    id: number;
    title: string;
    payments?: {
      id: number;
      amount: number;
      status: string;
      tip?: number;
      createdAt: string;
    }[];
  };
  payments?: {
    id: number;
    amount: number;
    status: string;
    tip?: number;
    createdAt: string;
  }[];
}

// Status badges with appropriate colors
const getStatusBadge = (status: string) => {
  const statusColors: Record<string, string> = {
    'Paid': 'bg-green-100 text-green-800',
    'Draft': 'bg-gray-100 text-gray-800',
    'Sent': 'bg-blue-100 text-blue-800',
    'Viewed': 'bg-purple-100 text-purple-800',
    'PartiallyPaid': 'bg-yellow-100 text-yellow-800',
    'Overdue': 'bg-red-100 text-red-800',
    'Cancelled': 'bg-gray-100 text-gray-800'
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[status] || 'bg-gray-100 text-gray-800'}`}>
      {status}
    </span>
  );
};

const InvoiceList: React.FC = () => {
  const history = useHistory();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<string>('All');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);    const fetchInvoices = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Explicitly request invoices with payments included
      const response = await api.get('/invoices', {
        params: {
          includePayments: true
        }
      });
      console.log('API Response:', response);
      
      // Process response data accounting for different API response structures
      let invoicesData: Invoice[] = [];
      
      if (Array.isArray(response.data)) {
        invoicesData = response.data;
      } else if (response.data && typeof response.data === 'object') {
        if (Array.isArray(response.data.data)) {
          invoicesData = response.data.data;
        } else if (response.data.invoices && Array.isArray(response.data.invoices)) {
          invoicesData = response.data.invoices;
        }
      }      // Debug payments data
      console.log('Invoices before processing:', invoicesData);
      
      // Process invoices to ensure consistent balance and status calculations
      const processedInvoices = invoicesData.map(invoice => {
        // Add logging to check if payments are available for this invoice
        console.log(`Processing invoice #${invoice.invoiceNumber} (ID: ${invoice.id}):`, {
          hasPayments: Boolean(invoice.payments),
          paymentCount: invoice.payments?.length || 0,
          jobId: invoice.job?.id,
        });
          // Calculate paid amount from direct invoice payments if available
        let paidAmount = 0;
        if (invoice.payments && invoice.payments.length > 0) {
          paidAmount = invoice.payments.reduce((sum, payment) => {
            if (payment.status === 'Completed') {
              return sum + Number(payment.amount) + (Number(payment.tip) || 0);
            }
            return sum;
          }, 0);
        }
        
        // Also check for job payments for this invoice
        if (invoice.job?.payments && invoice.job.payments.length > 0) {
          console.log(`Found job payments for invoice #${invoice.invoiceNumber}:`, invoice.job.payments);
          
          const jobPayments = invoice.job.payments.reduce((sum, payment) => {
            if (payment.status === 'Completed') {
              return sum + Number(payment.amount) + (Number(payment.tip) || 0);
            }
            return sum;
          }, 0);
          
          paidAmount += jobPayments;
        }
        
        // Calculate correct balance due (total - paidAmount)
        const total = Number(invoice.total) || 0;
        const computedBalanceDue = Math.max(0, total - paidAmount);
        
        // Log the calculation results
        console.log(`Invoice #${invoice.invoiceNumber} calculation:`, {
          total,
          paidAmount,
          computedBalanceDue
        });
        
        // Determine correct status based on computed balance
        let computedStatus = invoice.status;
        if (computedBalanceDue === 0 && invoice.status !== 'Cancelled') {
          computedStatus = 'Paid';
        } else if (computedBalanceDue > 0 && invoice.status === 'Paid') {
          // If status is Paid but balance is not zero, fix the inconsistency
          computedStatus = 'Pending';
        }
        
        return {
          ...invoice,
          // Store calculated values but we'll always recalculate from payment data for display
          balance: computedBalanceDue,
          status: computedStatus,
          paidAmount
        };
      });
      
      // Set invoices state with processed data
      setInvoices(processedInvoices);
      
      // Apply any current filters to the new data
      let filteredData = [...processedInvoices];
      
      // Apply status filter
      if (statusFilter !== 'All') {
        filteredData = filteredData.filter(invoice => invoice.status === statusFilter);
      }
      
      // Apply date filter
      if (dateFilter === 'ThisMonth') {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        filteredData = filteredData.filter(invoice => new Date(invoice.issuedAt) >= startOfMonth);
      } else if (dateFilter === 'LastMonth') {
        const now = new Date();
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
        filteredData = filteredData.filter(invoice => {
          const date = new Date(invoice.issuedAt);
          return date >= startOfLastMonth && date <= endOfLastMonth;
        });
      } else if (dateFilter === 'ThisYear') {
        const now = new Date();
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        filteredData = filteredData.filter(invoice => new Date(invoice.issuedAt) >= startOfYear);
      }
      
      // Apply search term
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filteredData = filteredData.filter(invoice => 
          invoice.invoiceNumber.toLowerCase().includes(term) ||
          invoice.client?.name.toLowerCase().includes(term) ||
          (invoice.job?.title?.toLowerCase().includes(term) || false)
        );
      }
      
      setFilteredInvoices(filteredData);
      
      // Reset to first page when data changes
      setCurrentPage(1);
    } catch (err: any) {
      console.error('Error fetching invoices:', err);
      setError(err.response?.data?.message || 'Failed to load invoices');
      setInvoices([]);
      setFilteredInvoices([]);
      toast.error('Error loading invoices');
    } finally {
      setLoading(false);
    }
  };

  // Refresh data when page regains focus
  React.useEffect(() => {
    const handleFocus = () => {
      console.log('Window regained focus, reloading invoice list');
      fetchInvoices();
    };

    window.addEventListener('focus', handleFocus);

    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Initial fetch on mount
  useEffect(() => {
    fetchInvoices();
  }, []);  // Helper function to calculate real status based on payments
  const calculateRealStatus = (invoice: Invoice): string => {
    // Always calculate balance directly from payment data for consistency
    let paidAmount = 0;
    
    // Check direct invoice payments
    if (invoice.payments && invoice.payments.length > 0) {
      paidAmount = invoice.payments.reduce((sum, payment) => {
        if (payment.status === 'Completed') {
          return sum + Number(payment.amount) + (Number(payment.tip) || 0);
        }
        return sum;
      }, 0);
    }
    
    // Also check for job payments
    if (invoice.job?.payments && invoice.job.payments.length > 0) {
      const jobPayments = invoice.job.payments.reduce((sum, payment) => {
        if (payment.status === 'Completed') {
          return sum + Number(payment.amount) + (Number(payment.tip) || 0);
        }
        return sum;
      }, 0);
      
      paidAmount += jobPayments;
    }
    
    const total = Number(invoice.total) || 0;
    const balanceDue = Math.max(0, total - paidAmount);
    
    // Determine real status based on calculated balance
    if (balanceDue === 0 && invoice.status !== 'Cancelled') {
      return 'Paid';
    } else if (balanceDue > 0 && invoice.status === 'Paid') {
      return 'Pending';
    }
    
    return invoice.status;
  };
  // Filter invoices based on search term and filters
  useEffect(() => {
    if (!Array.isArray(invoices)) {
      setFilteredInvoices([]);
      return;
    }

    let result = [...invoices];
    
    // Apply status filter - using the computed status
    if (statusFilter !== 'All') {
      result = result.filter(invoice => calculateRealStatus(invoice) === statusFilter);
    }
    
    // Apply date filter
    if (dateFilter === 'ThisMonth') {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      result = result.filter(invoice => new Date(invoice.issuedAt) >= startOfMonth);
    } else if (dateFilter === 'LastMonth') {
      const now = new Date();
      const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      result = result.filter(invoice => {
        const date = new Date(invoice.issuedAt);
        return date >= startOfLastMonth && date <= endOfLastMonth;
      });
    } else if (dateFilter === 'ThisYear') {
      const now = new Date();
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      result = result.filter(invoice => new Date(invoice.issuedAt) >= startOfYear);
    }
    
    // Apply search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(invoice => 
        invoice.invoiceNumber.toLowerCase().includes(term) ||
        invoice.client.name.toLowerCase().includes(term) ||
        (invoice.job?.title?.toLowerCase().includes(term) || false)
      );
    }
    
    setFilteredInvoices(result);
    setCurrentPage(1); // Reset to first page after filtering
  }, [invoices, statusFilter, dateFilter, searchTerm]);
  // Calculate paginated data
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentInvoices = Array.isArray(filteredInvoices) ? 
    filteredInvoices.slice(indexOfFirstItem, indexOfLastItem) : [];
  const totalPages = Math.ceil((Array.isArray(filteredInvoices) ? filteredInvoices.length : 0) / itemsPerPage);

  const handleCreateInvoice = () => {
    history.push('/invoices/new');
  };
  const handleViewInvoice = (id: number) => {
    history.push(`/invoices/${id}`);
  };

  const handleEditInvoice = (id: number) => {
    history.push(`/invoices/${id}/edit`);
  };

  const handleBulkDelete = async () => {
    // Implement bulk delete
  };

  const handleBulkExport = async () => {
    // Implement bulk export
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Invoices</h1>
        <Button 
          variant="primary" 
          onClick={handleCreateInvoice}
        >
          Create Invoice
        </Button>
      </div>
      
      {error && (
        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4">
          <p>{error}</p>
        </div>
      )}
      
      <Card className="p-6">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center space-y-4 md:space-y-0 mb-6">
          <div className="w-full md:w-1/3">
            <Input
              type="text"
              placeholder="Search invoices..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full"
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Sent">Sent</option>
              <option value="Viewed">Viewed</option>
              <option value="Paid">Paid</option>
              <option value="PartiallyPaid">Partially Paid</option>
              <option value="Overdue">Overdue</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            
            <select
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="All">All Time</option>
              <option value="ThisMonth">This Month</option>
              <option value="LastMonth">Last Month</option>
              <option value="ThisYear">This Year</option>
            </select>
          </div>
        </div>
        
        {filteredInvoices.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-4">No invoices found</p>
            <Button variant="secondary" onClick={handleCreateInvoice}>
              Create Your First Invoice
            </Button>
          </div>
        ) : (
          <>            <Table 
              columns={[
                { 
                  header: 'Invoice #', 
                  accessor: 'invoiceNumber',
                  sortable: true
                },
                { 
                  header: 'Client', 
                  accessor: invoice => invoice.client.name
                },
                { 
                  header: 'Job', 
                  accessor: invoice => invoice.job?.title || '-'
                },
                { 
                  header: 'Created Date',
                  accessor: invoice => formatDate(invoice.issuedAt)
                },
                {
                  header: 'Due By', 
                  accessor: invoice => invoice.dueDate ? formatDate(invoice.dueDate) : '-'
                },
                { 
                  header: 'Total', 
                  accessor: invoice => formatCurrency(invoice.total)
                },                { 
                  header: 'Due', 
                  accessor: invoice => {
                    // Always calculate the balance due directly from payment data
                    // to ensure consistency with the invoice detail view
                    let paidAmount = 0;
                    
                    // Check direct invoice payments
                    if (invoice.payments && invoice.payments.length > 0) {
                      paidAmount = invoice.payments.reduce((sum, payment) => {
                        if (payment.status === 'Completed') {
                          return sum + Number(payment.amount) + (Number(payment.tip) || 0);
                        }
                        return sum;
                      }, 0);
                    }
                    
                    // Also check for job payments
                    if (invoice.job?.payments && invoice.job.payments.length > 0) {
                      const jobPayments = invoice.job.payments.reduce((sum, payment) => {
                        if (payment.status === 'Completed') {
                          return sum + Number(payment.amount) + (Number(payment.tip) || 0);
                        }
                        return sum;
                      }, 0);
                      
                      paidAmount += jobPayments;
                    }
                    
                    const total = Number(invoice.total) || 0;
                    const balanceDue = Math.max(0, total - paidAmount);
                    
                    return (
                      <div className="text-right">
                        {balanceDue <= 0 ? (
                          <div>
                            <span className="text-green-600 font-medium">{formatCurrency(0)} Paid</span>
                            <div className="text-xs text-green-500 mt-1">Paid in Full</div>
                          </div>
                        ) : (
                          <div>
                            <span className="text-red-600 font-medium">{formatCurrency(balanceDue)}</span>
                            <div className="text-xs text-red-500 mt-1">Outstanding</div>
                          </div>
                        )}
                      </div>
                    );
                  }
                },                { 
                  header: 'Status', 
                  accessor: invoice => {
                    // Always use calculateRealStatus for consistent status determination
                    const realStatus = calculateRealStatus(invoice);
                    return getStatusBadge(realStatus);
                  }
                },
                {
                  header: 'Actions',
                  accessor: invoice => (
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleViewInvoice(invoice.id)}
                      >
                        View
                      </Button>
                      {invoice.status === 'Draft' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleEditInvoice(invoice.id)}
                        >
                          Edit
                        </Button>
                      )}
                    </div>
                  )
                }
              ]}
              data={currentInvoices}
              onRowClick={item => handleViewInvoice(item.id)}
            />
            
            {/* Pagination */}
            <div className="flex justify-between items-center mt-4">
              <div>
                Showing {indexOfFirstItem + 1}-
                {Math.min(indexOfLastItem, filteredInvoices.length)} of {filteredInvoices.length} invoices
              </div>
              <div className="flex space-x-2">                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default InvoiceList;
