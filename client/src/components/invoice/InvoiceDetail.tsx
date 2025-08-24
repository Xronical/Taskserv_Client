import React, { useState, useEffect } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, LoadingSpinner } from '../index';
import { toast } from 'react-toastify';
import { api } from '../../utils/apiConfig';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { 
  DownloadIcon, 
  MailIcon, 
  PencilAltIcon, 
  CurrencyDollarIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  ClockIcon,
  EyeIcon,
  PhoneIcon,
  LocationMarkerIcon,
  OfficeBuildingIcon,
  CalendarIcon,
  UserIcon,
  CreditCardIcon,
  ClipboardCheckIcon,
  PrinterIcon,
  ShareIcon,
  RefreshIcon
} from '@heroicons/react/outline';
import { CheckCircleIcon as CheckCircleIconSolid } from '@heroicons/react/solid';

interface InvoiceItem {
  id: number;
  name: string;
  description?: string;
  quantity: number;
  price: number;
  subtotal: number;
  total: number;
  taxRate?: {
    id: number;
    name: string;
    rate: number;
  };
}

interface Invoice {
  id: number;
  invoiceNumber: string;
  subtotal: number;
  tax: number;
  total: number;
  balance: number;
  status: string;
  issuedAt: string;
  dueDate?: string;
  notes?: string;
  client: {
    id: number;
    name: string;
    email?: string;
    phone?: string;
    address?: string;
  };
  job?: {
    id: number;
    title: string;
  };
  items: InvoiceItem[];
  template?: {
    id: number;
    name: string;
  };
}

const getStatusBadge = (status: string) => {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'Paid':
        return {
          icon: CheckCircleIconSolid,
          classes: 'bg-green-500/20 text-green-100 border border-green-400/30'
        };
      case 'Draft':
        return {
          icon: DocumentTextIcon,
          classes: 'bg-gray-500/20 text-gray-100 border border-gray-400/30'
        };
      case 'Sent':
        return {
          icon: MailIcon,
          classes: 'bg-blue-500/20 text-blue-100 border border-blue-400/30'
        };
      case 'Viewed':
        return {
          icon: EyeIcon,
          classes: 'bg-purple-500/20 text-purple-100 border border-purple-400/30'
        };
      case 'PartiallyPaid':
        return {
          icon: ClockIcon,
          classes: 'bg-yellow-500/20 text-yellow-100 border border-yellow-400/30'
        };
      case 'Overdue':
        return {
          icon: ExclamationCircleIcon,
          classes: 'bg-red-500/20 text-red-100 border border-red-400/30'
        };
      case 'Cancelled':
        return {
          icon: ExclamationCircleIcon,
          classes: 'bg-gray-500/20 text-gray-100 border border-gray-400/30'
        };
      default:
        return {
          icon: DocumentTextIcon,
          classes: 'bg-gray-500/20 text-gray-100 border border-gray-400/30'
        };
    }
  };

  const { icon: Icon, classes } = getStatusConfig(status);

  return (
    <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold backdrop-blur-sm invoice-status-pill ${classes}`}>
      <Icon className="h-4 w-4 mr-2" />
      {status}
    </span>
  );
};

const InvoiceDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paidAmount, setPaidAmount] = useState<number>(0);  useEffect(() => {
    const fetchInvoice = async () => {
      if (!id) {
        setError('Invoice ID is missing. Please select a valid invoice.');
        setLoading(false);
        return;
      }
      
      // Ensure the ID is a valid number
      const invoiceId = parseInt(id);
      if (isNaN(invoiceId)) {
        setError('Invalid invoice ID. Please select a valid invoice.');
        setLoading(false);
        return;
      }
      
      setLoading(true);
      setError(null);
      
      try {
        console.log(`Fetching invoice with ID: ${invoiceId}`);
        const response = await api.get(`/invoices/${invoiceId}`);
        
        if (!response.data || (!response.data.data && !response.data.id)) {
          throw new Error('Invalid response format from server');
        }
        
        let invoiceData = response.data.data || response.data;
        
        // Verify we have a valid invoice with client information
        if (!invoiceData.client || !invoiceData.client.id) {
          console.error('Invoice is missing client information:', invoiceData);
          throw new Error('Invoice data is incomplete or invalid');
        }
        
        console.log(`Successfully fetched invoice #${invoiceData.invoiceNumber} for client: ${invoiceData.client.name} (ID: ${invoiceData.client.id})`);
        
        
        // If invoice is linked to a job, recalculate totals from current job data
        if (invoiceData.job?.id) {
          try {
            const [jobItemsResponse, taxRatesResponse, paymentsResponse] = await Promise.all([
              api.get(`/jobs/${invoiceData.job.id}/items`),
              api.get('/tax-rates'),
              api.get(`/payments/job/${invoiceData.job.id}`)
            ]);
            
            const jobItems = jobItemsResponse.data?.data || [];
            const taxRates = taxRatesResponse.data?.data || [];
            const payments = paymentsResponse.data?.data || [];
            
            // Recalculate totals using same logic as JobItemsTab
            let recalculatedSubtotal = 0;
            let recalculatedTax = 0;
            
            // Process items and update with current calculations
            const updatedItems = jobItems.map((item: any) => {
              const itemSubtotal = Number((item.quantity * item.price - (item.discount || 0)).toFixed(2));
              recalculatedSubtotal += itemSubtotal;
              
              let itemTax = 0;
              if (item.isTaxable && item.taxRateId) {
                // Use stored tax amount if available, otherwise calculate
                if (typeof item.taxAmount === 'number' && !isNaN(item.taxAmount)) {
                  itemTax = Number(item.taxAmount.toFixed(2));
                } else {
                  // Calculate based on tax rate
                  const taxRate = taxRates.find((tr: any) => tr.id === item.taxRateId);
                  if (taxRate) {
                    itemTax = Number((itemSubtotal * (taxRate.rate / 100)).toFixed(2));
                  }
                }
                recalculatedTax += itemTax;
              }
              
              return {
                id: item.id,
                name: item.name,
                description: item.description,
                quantity: item.quantity,
                price: item.price,
                subtotal: itemSubtotal,
                total: Number((itemSubtotal + itemTax).toFixed(2)),
                taxRate: item.taxRateId ? taxRates.find((tr: any) => tr.id === item.taxRateId) : null
              };
            });
              // Calculate balance using current payment data
            const paidAmount = payments.reduce((sum: number, payment: any) => {
              if (payment.status === 'Completed') {
                return sum + (Number(payment.amount) || 0) + (Number(payment.tip) || 0);
              }
              return sum;
            }, 0);
            
            const recalculatedTotal = Number((recalculatedSubtotal + recalculatedTax).toFixed(2));
            const recalculatedBalance = Number((recalculatedTotal - paidAmount).toFixed(2));
            
            // Update invoice data with recalculated values
            invoiceData = {
              ...invoiceData,
              subtotal: recalculatedSubtotal,
              tax: recalculatedTax,
              total: recalculatedTotal,
              balance: recalculatedBalance,
              items: updatedItems
            };
            
            // Store paid amount for display
            setPaidAmount(paidAmount);
              console.log('Recalculated invoice totals from job data:', {
              subtotal: recalculatedSubtotal,
              tax: recalculatedTax,
              total: recalculatedTotal,
              balance: recalculatedBalance,
              paidAmount
            });
            
            // Show user that data was recalculated
            console.log('✅ Invoice totals synchronized with current job data');
          } catch (jobErr) {
            console.error('Error recalculating invoice from job data:', jobErr);
            // Fall back to stored invoice data if job recalculation fails
          }        }
        
        setInvoice(invoiceData);
          // If not already calculated from job data
        if (!invoiceData.job?.id) {
          // Check for direct invoice payments first
          let calculatedPaidAmount = 0;
          
          if (invoiceData.payments && invoiceData.payments.length > 0) {
            calculatedPaidAmount = invoiceData.payments.reduce((sum, payment) => {
              if (payment.status === 'Completed') {
                return sum + Number(payment.amount) + (Number(payment.tip) || 0);
              }
              return sum;
            }, 0);
          } else {
            // Fall back to basic calculation if no payments data
            calculatedPaidAmount = invoiceData.total - invoiceData.balance;
          }
          
          console.log('Calculated paid amount:', calculatedPaidAmount);
          setPaidAmount(calculatedPaidAmount);
        }
      } catch (err: any) {
        console.error('Error fetching invoice:', err);
        setError(err.response?.data?.message || 'Failed to load invoice');
        toast.error('Error loading invoice');
      } finally {
        setLoading(false);
      }
    };

    fetchInvoice();
  }, [id]);

  const handleEdit = () => {
    history.push(`/invoices/${id}/edit`);
  };

  const handleEmail = () => {
    history.push(`/invoices/${id}/email`);
  };

  const handleBack = () => {
    history.push('/invoices');
  };  const handleDownloadPDF = async () => {
    if (!id) return;
    
    try {
      const invoiceId = parseInt(id);
      if (isNaN(invoiceId)) {
        toast.error('Invalid invoice ID');
        return;
      }
      
      // Use axios to make authenticated request for PDF blob
      const response = await api.get(`/invoices/${invoiceId}/pdf`, {
        responseType: 'blob'
      });
      
      // Create blob and download link
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Invoice-${invoiceId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Error downloading PDF');
      console.error('PDF download error:', err);
    }
  };

  const handleMarkAsPaid = async () => {
    if (!invoice) return;
    
    try {
      await api.patch(`/invoices/${id}/status`, { status: 'Paid' });
      setInvoice({ ...invoice, status: 'Paid', balance: 0 });
      toast.success('Invoice marked as paid');
    } catch (err: any) {
      toast.error('Failed to update invoice status');
    }
  };if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Header Skeleton */}
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-r from-gray-400 to-gray-500 px-8 py-16">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center space-x-4">
                  <div className="bg-white/30 rounded-xl p-3 w-14 h-14 invoice-skeleton"></div>
                  <div className="space-y-2">
                    <div className="h-8 w-48 bg-white/30 rounded invoice-skeleton"></div>
                    <div className="h-4 w-32 bg-white/20 rounded invoice-skeleton"></div>
                  </div>
                </div>
                <div className="mt-4 lg:mt-0 h-8 w-24 bg-white/30 rounded-full invoice-skeleton"></div>
              </div>
            </div>
            <div className="px-8 py-6 space-y-3">
              <div className="flex gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-10 w-32 bg-gray-200 rounded invoice-skeleton"></div>
                ))}
              </div>
            </div>
          </Card>
          
          {/* Content Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="overflow-hidden">
                  <div className="px-6 py-4 bg-gray-100">
                    <div className="h-6 w-48 bg-gray-300 rounded invoice-skeleton"></div>
                  </div>
                  <div className="p-6 space-y-4">
                    {[1, 2, 3].map((j) => (
                      <div key={j} className="h-4 bg-gray-200 rounded invoice-skeleton" style={{ width: `${Math.random() * 40 + 60}%` }}></div>
                    ))}
                  </div>
                </Card>
              ))}
            </div>
            
            {/* Sidebar Skeleton */}
            <div className="space-y-8">
              <Card className="overflow-hidden">
                <div className="px-6 py-4 bg-gray-100">
                  <div className="h-6 w-32 bg-gray-300 rounded invoice-skeleton"></div>
                </div>
                <div className="p-6 space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-4 bg-gray-200 rounded invoice-skeleton" style={{ width: `${Math.random() * 30 + 70}%` }}></div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }  if (error || !invoice) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-16">
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-r from-red-500 to-red-600 px-8 py-12 text-center">
              <div className="bg-white/20 backdrop-blur-sm rounded-full p-4 w-16 h-16 mx-auto mb-4">
                <ExclamationCircleIcon className="h-8 w-8 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">Invoice Not Found</h1>
              <p className="text-red-100">
                {error || 'Invoice not found or may be associated with the wrong client'}
              </p>
            </div>
            <div className="p-8 text-center bg-white">
              <p className="text-gray-700 mb-6 leading-relaxed">
                This could happen if the invoice was created for a different client or if there's a data integrity issue.
                Please check the invoice number and try again.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button 
                  variant="primary" 
                  onClick={handleBack}
                  className="flex items-center justify-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  Return to Invoice List
                </Button>
                <Button 
                  variant="secondary" 
                  onClick={() => window.location.reload()}
                  className="flex items-center justify-center"
                >
                  <RefreshIcon className="h-4 w-4 mr-2" />
                  Refresh Page
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">      {/* Top Navigation Bar */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <Button
              variant="secondary"
              onClick={handleBack}
              className="flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Invoices
            </Button>
            
            <div className="flex gap-3">              <Button
                variant="secondary"
                onClick={handleDownloadPDF}
                className="flex items-center"
              >
                <DownloadIcon className="h-4 w-4 mr-2" />
                Download PDF
              </Button>

              <Button
                variant="primary"
                onClick={handleEmail}
                className="flex items-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              >
                <MailIcon className="h-4 w-4 mr-2" />
                Send Email
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Section */}
        <div className="bg-white rounded-2xl shadow-xl border border-white/20 overflow-hidden invoice-fade-in">
          <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 px-8 py-6 invoice-header-gradient">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-white/20 backdrop-blur-sm rounded-xl p-3">
                  <DocumentTextIcon className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-white mb-1">
                    Invoice #{invoice.invoiceNumber}
                  </h1>
                  <div className="flex items-center space-x-4 text-blue-100">
                    <span className="flex items-center">
                      <CalendarIcon className="h-4 w-4 mr-1" />
                      {formatDate(invoice.issuedAt)}
                    </span>
                    {invoice.dueDate && (
                      <span className="flex items-center">
                        <ClockIcon className="h-4 w-4 mr-1" />
                        Due {formatDate(invoice.dueDate)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Status Badge */}
              <div className="mt-4 lg:mt-0">
                {getStatusBadge(invoice.status)}
                
                {/* Data Sync Indicator */}
                {invoice.job?.id && (
                  <div className="mt-2">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-100 border border-green-400/30" title="Data synchronized with job">
                      <RefreshIcon className="h-3 w-3 mr-1" />
                      Live Data
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="px-8 py-6 bg-white border-b border-gray-100 invoice-actions">
            <div className="flex flex-wrap gap-3">              <Button
                variant="secondary"
                onClick={handleDownloadPDF}
                className="flex items-center invoice-action-button hover:shadow-lg transition-all duration-200"
              >
                <DownloadIcon className="h-4 w-4 mr-2" />
                Download PDF
              </Button>
              
              <Button
                variant="primary"
                onClick={handleEmail}
                className="flex items-center invoice-action-button bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg"
              >
                <MailIcon className="h-4 w-4 mr-2" />
                Email Invoice
              </Button>
              
              {invoice.status === 'Draft' && (
                <Button
                  variant="primary"
                  onClick={handleEdit}
                  className="flex items-center invoice-action-button bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-lg"
                >
                  <PencilAltIcon className="h-4 w-4 mr-2" />
                  Edit Invoice
                </Button>
              )}
              
              {invoice.status !== 'Paid' && (
                <Button
                  variant="success"
                  onClick={handleMarkAsPaid}
                  className="flex items-center invoice-action-button bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-lg"
                >
                  <CurrencyDollarIcon className="h-4 w-4 mr-2" />
                  Mark as Paid
                </Button>
              )}
            </div>
          </div>
        </div>        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Details */}
          <div className="lg:col-span-2 space-y-8 invoice-fade-in-delay">
            {/* Invoice Information */}
            <Card className="overflow-hidden invoice-card-hover">
              <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <DocumentTextIcon className="h-5 w-5 mr-2 text-blue-600" />
                  Invoice Details
                </h2>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center">
                      <CalendarIcon className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-sm font-medium text-gray-500">Issued Date:</span>
                      <span className="ml-2 text-sm text-gray-900">{formatDate(invoice.issuedAt)}</span>
                    </div>
                    
                    {invoice.dueDate && (
                      <div className="flex items-center">
                        <ClockIcon className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-sm font-medium text-gray-500">Due Date:</span>
                        <span className="ml-2 text-sm text-gray-900">{formatDate(invoice.dueDate)}</span>
                      </div>
                    )}
                    
                    {invoice.job && (
                      <div className="flex items-center">
                        <ClipboardCheckIcon className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-sm font-medium text-gray-500">Related Job:</span>
                        <a 
                          href={`/jobs/${invoice.job.id}`} 
                          className="ml-2 text-sm text-blue-600 hover:text-blue-800 underline"
                        >
                          {invoice.job.title || `Job #${invoice.job.id}`}
                        </a>
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center">
                      <UserIcon className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-sm font-medium text-gray-500">Status:</span>
                      <span className="ml-2">{getStatusBadge(invoice.status)}</span>
                    </div>
                    
                    {invoice.template && (
                      <div className="flex items-center">
                        <DocumentTextIcon className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-sm font-medium text-gray-500">Template:</span>
                        <span className="ml-2 text-sm text-gray-900">{invoice.template.name}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>            {/* Invoice Items */}
            <Card className="overflow-hidden invoice-card-hover">
              <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <ClipboardCheckIcon className="h-5 w-5 mr-2 text-blue-600" />
                  Invoice Items
                </h2>
              </div>
              <div className="overflow-x-auto invoice-table-container">
                <table className="min-w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Item
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Qty
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Price
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Tax
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {invoice.items.map((item, index) => (
                      <tr key={item.id} className={`invoice-table-row transition-colors duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{item.name}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-500 max-w-xs truncate">
                            {item.description || '-'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                          {item.quantity}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                          {formatCurrency(item.price)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                          {item.taxRate ? `${item.taxRate.name} (${item.taxRate.rate}%)` : 'No Tax'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
                          {formatCurrency(item.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {/* Invoice Totals */}
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-t border-gray-200 invoice-totals-section">
                  <div className="px-6 py-4 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-600">Subtotal:</span>
                      <span className="text-sm font-medium text-gray-900">{formatCurrency(invoice.subtotal)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-600">Tax:</span>
                      <span className="text-sm font-medium text-gray-900">{formatCurrency(invoice.tax)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-3 border-t border-gray-300">
                      <span className="text-lg font-bold text-gray-900">Total:</span>
                      <span className="text-lg font-bold text-gray-900">{formatCurrency(invoice.total)}</span>
                    </div>
                    
                    {paidAmount > 0 && (
                      <div className="flex justify-between items-center pt-2">
                        <span className="text-sm font-medium text-gray-600">Amount Paid:</span>
                        <span className="text-sm font-medium text-green-600">
                          {formatCurrency(paidAmount)}
                        </span>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center pt-3 border-t border-gray-300">
                      <span className="text-lg font-bold text-gray-900">Balance Due:</span>
                      <div className="text-right">
                        {Number(invoice.balance) <= 0 ? (
                          <div className="flex items-center text-green-600">
                            <CheckCircleIcon className="h-5 w-5 mr-2" />
                            <span className="text-lg font-bold">Paid in Full</span>
                          </div>
                        ) : (
                          <div className="invoice-balance-highlight">
                            <span className="text-lg font-bold text-red-600">
                              {formatCurrency(Number(invoice.balance))}
                            </span>
                            <div className="text-xs text-red-500 mt-1">Outstanding</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Card>            {/* Notes Section */}
            {invoice.notes && (
              <Card className="overflow-hidden invoice-card-hover">
                <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                    <DocumentTextIcon className="h-5 w-5 mr-2 text-blue-600" />
                    Notes
                  </h2>
                </div>
                <div className="p-6">
                  <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{invoice.notes}</p>
                </div>
              </Card>
            )}
          </div>

          {/* Right Column - Client Information & Quick Actions */}
          <div className="space-y-8">
            <Card className="overflow-hidden sticky top-8 invoice-card-hover">
              <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <UserIcon className="h-5 w-5 mr-2 text-blue-600" />
                  Client Information
                </h2>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  <div>
                    <a 
                      href={`/clients/${invoice.client.id}`} 
                      className="text-lg font-semibold text-blue-600 hover:text-blue-800 transition-colors duration-200 flex items-center group"
                    >
                      <OfficeBuildingIcon className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform duration-200" />
                      {invoice.client.name}
                    </a>
                  </div>
                  
                  {invoice.client.email && (
                    <div className="flex items-center">
                      <MailIcon className="h-4 w-4 text-gray-400 mr-3" />
                      <a 
                        href={`mailto:${invoice.client.email}`}
                        className="text-sm text-gray-600 hover:text-blue-600 transition-colors duration-200"
                      >
                        {invoice.client.email}
                      </a>
                    </div>
                  )}
                  
                  {invoice.client.phone && (
                    <div className="flex items-center">
                      <PhoneIcon className="h-4 w-4 text-gray-400 mr-3" />
                      <a 
                        href={`tel:${invoice.client.phone}`}
                        className="text-sm text-gray-600 hover:text-blue-600 transition-colors duration-200"
                      >
                        {invoice.client.phone}
                      </a>
                    </div>
                  )}
                  
                  {invoice.client.address && (
                    <div className="flex items-start">
                      <LocationMarkerIcon className="h-4 w-4 text-gray-400 mr-3 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-gray-600">
                        <div>{invoice.client.address}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Card>

            {/* Quick Actions Card */}
            <Card className="overflow-hidden invoice-card-hover">
              <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <ClipboardCheckIcon className="h-5 w-5 mr-2 text-blue-600" />
                  Quick Actions
                </h2>
              </div>
              <div className="p-6 space-y-3">
                <Button 
                  variant="secondary" 
                  className="w-full flex items-center justify-center" 
                  onClick={handleEmail}
                >
                  <MailIcon className="h-4 w-4 mr-2" />
                  Send Email
                </Button>
                {invoice.status === 'Draft' && (
                  <Button 
                    variant="primary" 
                    className="w-full flex items-center justify-center" 
                    onClick={handleEdit}
                  >
                    <PencilAltIcon className="h-4 w-4 mr-2" />
                    Edit Invoice
                  </Button>
                )}
                {invoice.status !== 'Paid' && (
                  <Button 
                    variant="success" 
                    className="w-full flex items-center justify-center" 
                    onClick={handleMarkAsPaid}
                  >
                    <CheckCircleIcon className="h-4 w-4 mr-2" />
                    Mark as Paid
                  </Button>
                )}
              </div>
            </Card>

            {/* Invoice Summary Card */}
            <Card className="overflow-hidden invoice-card-hover">
              <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <CurrencyDollarIcon className="h-5 w-5 mr-2 text-blue-600" />
                  Financial Summary
                </h2>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Total Amount:</span>
                  <span className="text-lg font-bold text-gray-900">{formatCurrency(invoice.total)}</span>
                </div>
                
                {paidAmount > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">Amount Paid:</span>
                    <span className="text-sm font-medium text-green-600">{formatCurrency(paidAmount)}</span>
                  </div>
                )}
                
                <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                  <span className="text-sm font-medium text-gray-600">Balance Due:</span>
                  <span className={`text-lg font-bold ${invoice.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {formatCurrency(invoice.balance)}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">Status:</span>
                  <span>{getStatusBadge(invoice.status)}</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceDetail;
