import React, { useState, useEffect } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, LoadingSpinner } from '../index';
import { toast } from 'react-toastify';
import { api } from '../../utils/apiConfig';
import { formatCurrency, formatDate } from '../../utils/formatters';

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

const InvoiceDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paidAmount, setPaidAmount] = useState<number>(0);useEffect(() => {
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
        let invoiceData = response.data.data || response.data;
        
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
        
        // If not calculated from job data, calculate paid amount from invoice total and balance
        if (!invoiceData.job?.id) {
          const calculatedPaidAmount = invoiceData.total - invoiceData.balance;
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
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Invoice Not Found</h1>
          <Button variant="secondary" onClick={handleBack}>
            Back to Invoices
          </Button>
        </div>
        <Card className="p-6">
          <div className="text-center">
            <p className="text-gray-600 mb-4">{error || 'Invoice not found'}</p>
            <Button variant="primary" onClick={handleBack}>
              Return to Invoice List
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <Button variant="secondary" onClick={handleBack} className="mb-2">
            ← Back to Invoices
          </Button>
          <h1 className="text-2xl font-bold">Invoice #{invoice.invoiceNumber}</h1>
        </div>
        <div className="flex space-x-2">
          {invoice.status !== 'Paid' && (
            <Button variant="success" onClick={handleMarkAsPaid}>
              Mark as Paid
            </Button>
          )}
          <Button variant="secondary" onClick={handleEmail}>
            Email Invoice
          </Button>
          {invoice.status === 'Draft' && (
            <Button variant="primary" onClick={handleEdit}>
              Edit Invoice
            </Button>
          )}
        </div>
      </div>

      {/* Invoice Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Invoice Info */}
        <div className="lg:col-span-2">
          <Card className="p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xl font-semibold mb-2">Invoice #{invoice.invoiceNumber}</h2>
                <div className="space-y-1 text-sm text-gray-600">
                  <p>Issue Date: {formatDate(invoice.issuedAt)}</p>
                  {invoice.dueDate && <p>Due Date: {formatDate(invoice.dueDate)}</p>}
                  {invoice.job && <p>Job: {invoice.job.title}</p>}
                </div>
              </div>
              <div className="text-right">
                {getStatusBadge(invoice.status)}
                <div className="mt-2 text-sm text-gray-600">
                  <p>Total: <span className="font-semibold text-lg">{formatCurrency(invoice.total)}</span></p>
                  {invoice.balance > 0 && (
                    <p className="text-red-600">Balance Due: {formatCurrency(invoice.balance)}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Client Information */}
            <div className="border-t pt-4 mb-6">
              <h3 className="font-medium mb-2">Bill To:</h3>
              <div className="text-sm text-gray-600">
                <p className="font-medium">{invoice.client.name}</p>
                {invoice.client.email && <p>{invoice.client.email}</p>}
                {invoice.client.phone && <p>{invoice.client.phone}</p>}
                {invoice.client.address && <p>{invoice.client.address}</p>}
              </div>
            </div>

            {/* Line Items */}
            <div className="border-t pt-4">
              <h3 className="font-medium mb-4">Items</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Item</th>
                      <th className="text-right py-2">Qty</th>
                      <th className="text-right py-2">Rate</th>
                      <th className="text-right py-2">Tax</th>
                      <th className="text-right py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item) => (
                      <tr key={item.id} className="border-b">
                        <td className="py-2">
                          <div>
                            <p className="font-medium">{item.name}</p>
                            {item.description && (
                              <p className="text-sm text-gray-600">{item.description}</p>
                            )}
                          </div>
                        </td>
                        <td className="text-right py-2">{item.quantity}</td>
                        <td className="text-right py-2">{formatCurrency(item.price)}</td>
                        <td className="text-right py-2">
                          {item.taxRate ? `${item.taxRate.name} (${item.taxRate.rate}%)` : 'No Tax'}
                        </td>
                        <td className="text-right py-2">{formatCurrency(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>            {/* Totals */}
            <div className="border-t pt-4 mt-4">
              <div className="flex justify-end">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatCurrency(invoice.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax:</span>
                    <span>{formatCurrency(invoice.tax)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>Total:</span>
                    <span>{formatCurrency(invoice.total)}</span>
                  </div>
                  {paidAmount > 0 && (
                    <div className="flex justify-between pt-2">
                      <span className="text-gray-700 font-medium">Paid:</span>
                      <span className="font-semibold text-green-600">{formatCurrency(paidAmount)}</span>
                    </div>
                  )}                  <div className="flex justify-between pt-2 border-t mt-2">
                    <span className="text-gray-800 font-bold">Balance Due:</span>
                    <span className={`font-bold ${invoice.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {formatCurrency(invoice.balance)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Notes */}
            {invoice.notes && (
              <div className="border-t pt-4 mt-4">
                <h3 className="font-medium mb-2">Notes</h3>
                <p className="text-sm text-gray-600">{invoice.notes}</p>
              </div>
            )}
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card className="p-4">
            <h3 className="font-medium mb-4">Quick Actions</h3>            <div className="space-y-2">
              <Button variant="secondary" className="w-full" onClick={handleEmail}>
                Send Email
              </Button>
              {invoice.status === 'Draft' && (
                <Button variant="secondary" className="w-full" onClick={handleEdit}>
                  Edit Invoice
                </Button>
              )}
              {invoice.status !== 'Paid' && (
                <Button variant="secondary" className="w-full" onClick={handleMarkAsPaid}>
                  Mark as Paid
                </Button>
              )}
            </div>
          </Card>

          {/* Invoice Info */}
          <Card className="p-4">
            <h3 className="font-medium mb-4">Invoice Information</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Status:</span>
                <span>{getStatusBadge(invoice.status)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Issue Date:</span>
                <span>{formatDate(invoice.issuedAt)}</span>
              </div>
              {invoice.dueDate && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Due Date:</span>
                  <span>{formatDate(invoice.dueDate)}</span>
                </div>
              )}
              {invoice.template && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Template:</span>
                  <span>{invoice.template.name}</span>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default InvoiceDetail;
