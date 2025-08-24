import React, { useState, useEffect } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, LoadingSpinner } from '../../components';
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
  tax: number;
  total: number;
}

interface Payment {
  id: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  status: string;
  collectedBy?: {
    id: number;
    name: string;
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
  sentAt?: string;
  paidAt?: string;
  dueDate?: string;
  notes?: string;
  client: {
    id: number;
    name: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
  };
  job?: {
    id: number;
    title: string;
  };
  items: InvoiceItem[];
  payments: Payment[];
}

const InvoiceView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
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
        const response = await api.get(`/invoices/${invoiceId}`);
        setInvoice(response.data);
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
  const handleDownloadPDF = async () => {
    if (!id) return;
    
    try {
      const invoiceId = parseInt(id);
      if (isNaN(invoiceId)) {
        toast.error('Invalid invoice ID');
        return;
      }
      
      // Use window.open for direct download
      window.open(`${api.defaults.baseURL}/invoices/${invoiceId}/pdf`, '_blank');
    } catch (err) {
      toast.error('Error downloading PDF');
    }
  };

  const handleMarkAsSent = async () => {
    if (!id) return;
    
    try {
      const invoiceId = parseInt(id);
      if (isNaN(invoiceId)) {
        toast.error('Invalid invoice ID');
        return;
      }
      
      await api.post(`/invoices/${invoiceId}/mark-sent`);
      toast.success('Invoice marked as sent');
      
      // Refresh invoice data
      const response = await api.get(`/invoices/${invoiceId}`);
      setInvoice(response.data);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Error marking invoice as sent');
    }
  };
  const handleEdit = () => {
    history.push(`/invoices/${id}/edit`);
  };

  const handleRecordPayment = () => {
    history.push(`/payments/new?invoiceId=${id}`);
  };

  const handleSendEmail = () => {
    history.push(`/invoices/${id}/email`);
  };
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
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
  }

  if (error || !invoice) {
    return (
      <Card className="p-6">
        <h2 className="text-xl font-semibold text-red-600">Error</h2>
        <p>{error || 'Invoice not found'}</p>
        <Button
          variant="secondary"
          className="mt-4"
          onClick={() => history.push('/invoices')}
        >
          Back to Invoices
        </Button>
      </Card>
    );
  }
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Top Navigation Bar */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <Button
              variant="secondary"
              onClick={() => history.push('/invoices')}
              className="flex items-center"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Invoices
            </Button>
            
            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={handleDownloadPDF}
                className="flex items-center"
              >
                <DownloadIcon className="h-4 w-4 mr-2" />
                Download PDF
              </Button>

              {(invoice.status === 'Draft' || invoice.status === 'Sent' || (invoice.status === 'PartiallyPaid' && invoice.balance > 0)) && (
                <Button
                  variant="primary"
                  onClick={handleSendEmail}
                  className="flex items-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                >
                  <MailIcon className="h-4 w-4 mr-2" />
                  {invoice.status === 'Draft' ? 'Send Email' : 'Resend Email'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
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
                <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold backdrop-blur-sm invoice-status-pill ${
                  invoice.status === 'Paid' ? 'bg-green-500/20 text-green-100 border border-green-400/30' :
                  invoice.status === 'Overdue' ? 'bg-red-500/20 text-red-100 border border-red-400/30' :
                  invoice.status === 'Draft' ? 'bg-gray-500/20 text-gray-100 border border-gray-400/30' :
                  invoice.status === 'Sent' ? 'bg-blue-500/20 text-blue-100 border border-blue-400/30' :
                  invoice.status === 'PartiallyPaid' ? 'bg-yellow-500/20 text-yellow-100 border border-yellow-400/30' :
                  'bg-gray-500/20 text-gray-100 border border-gray-400/30'
                }`}>
                  {invoice.status === 'Paid' && <CheckCircleIconSolid className="h-4 w-4 mr-2" />}
                  {invoice.status === 'Overdue' && <ExclamationCircleIcon className="h-4 w-4 mr-2" />}
                  {invoice.status === 'Draft' && <DocumentTextIcon className="h-4 w-4 mr-2" />}
                  {invoice.status === 'Sent' && <MailIcon className="h-4 w-4 mr-2" />}
                  {invoice.status === 'PartiallyPaid' && <ClockIcon className="h-4 w-4 mr-2" />}
                  {invoice.status}
                </span>
                
                {/* Data Mismatch Warning */}
                {(invoice.status === 'Paid' && invoice.balance > 0) && (
                  <div className="mt-2">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-orange-500/20 text-orange-100 border border-orange-400/30" title="Status and balance don't match - data may need updating">
                      <ExclamationCircleIcon className="h-3 w-3 mr-1" />
                      Data Mismatch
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
              
              {(invoice.status === 'Draft' || invoice.status === 'Sent' || (invoice.status === 'PartiallyPaid' && invoice.balance > 0)) && (                <Button
                  variant="primary"
                  onClick={handleSendEmail}
                  className="flex items-center invoice-action-button bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg"
                >
                  <MailIcon className="h-4 w-4 mr-2" />
                  {invoice.status === 'Draft' ? 'Send Email' : 'Resend Email'}
                </Button>
              )}
              
              {invoice.status === 'Draft' && (                <Button
                  variant="secondary"
                  onClick={handleMarkAsSent}
                  className="flex items-center invoice-action-button hover:shadow-lg transition-all duration-200"
                >
                  <CheckCircleIcon className="h-4 w-4 mr-2" />
                  Mark as Sent
                </Button>
              )}
                <Button
                variant="secondary"
                onClick={handleEdit}
                className="flex items-center invoice-action-button hover:shadow-lg transition-all duration-200"
              >
                <PencilAltIcon className="h-4 w-4 mr-2" />
                Edit
              </Button>
              
              {invoice.balance > 0 && invoice.status !== 'Paid' && (                <Button
                  variant="success"
                  onClick={handleRecordPayment}
                  className="flex items-center invoice-action-button bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 shadow-lg"
                >
                  <CurrencyDollarIcon className="h-4 w-4 mr-2" />
                  Record Payment
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Main Details */}          <div className="lg:col-span-2 space-y-8 invoice-fade-in-delay">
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
                          href={`/jobs/${invoice.job.jobNumber}`} 
                          className="ml-2 text-sm text-blue-600 hover:text-blue-800 underline"
                        >
                          {invoice.job.title || `Job #${invoice.job.id}`}
                        </a>
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-4">
                    {invoice.sentAt && (
                      <div className="flex items-center">
                        <MailIcon className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-sm font-medium text-gray-500">Sent Date:</span>
                        <span className="ml-2 text-sm text-gray-900">{formatDate(invoice.sentAt)}</span>
                      </div>
                    )}
                    
                    {invoice.paidAt && (
                      <div className="flex items-center">
                        <CheckCircleIcon className="h-4 w-4 text-green-500 mr-2" />
                        <span className="text-sm font-medium text-gray-500">Paid Date:</span>
                        <span className="ml-2 text-sm text-gray-900">{formatDate(invoice.paidAt)}</span>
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
              </div>              <div className="overflow-x-auto invoice-table-container">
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
                          {formatCurrency(item.tax)}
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
                    
                    {(invoice.payments.length > 0 || invoice.balance < invoice.total) && (
                      <div className="flex justify-between items-center pt-2">
                        <span className="text-sm font-medium text-gray-600">Amount Paid:</span>
                        <span className="text-sm font-medium text-green-600">
                          {formatCurrency(Math.max(0, invoice.total - invoice.balance))}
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
            </Card>            {/* Payment History */}
            {invoice.payments.length > 0 && (
              <Card className="overflow-hidden invoice-card-hover">
                <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                    <CreditCardIcon className="h-5 w-5 mr-2 text-blue-600" />
                    Payment History
                  </h2>
                </div>
                <div className="overflow-x-auto invoice-table-container">
                  <table className="min-w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Method
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Collected By
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {invoice.payments.map((payment, index) => (
                        <tr key={payment.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatDate(payment.paymentDate)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {payment.paymentMethod}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              payment.status === 'Completed' ? 'bg-green-100 text-green-800' :
                              payment.status === 'Failed' ? 'bg-red-100 text-red-800' :
                              payment.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {payment.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {payment.collectedBy?.name || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
                            {formatCurrency(payment.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* Notes Section */}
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

          {/* Right Column - Client Information */}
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
                        {(invoice.client.city || invoice.client.state || invoice.client.zipCode) && (
                          <div className="mt-1">
                            {[
                              invoice.client.city,
                              invoice.client.state,
                              invoice.client.zipCode
                            ].filter(Boolean).join(', ')}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoiceView;
