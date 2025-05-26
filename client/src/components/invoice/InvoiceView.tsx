import React, { useState, useEffect } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, LoadingSpinner } from '../../components';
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
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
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
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Invoice #{invoice.invoiceNumber}</h1>
        <div className="flex space-x-2">          <Button
            variant="secondary"
            onClick={handleDownloadPDF}
          >
            Download PDF
          </Button>
          
          {(invoice.status === 'Draft' || invoice.status === 'Sent') && (
            <Button
              variant="primary"
              onClick={handleSendEmail}
            >
              Send Email
            </Button>
          )}
          
          {invoice.status === 'Draft' && (
            <Button
              variant="primary"
              onClick={handleMarkAsSent}
            >
              Mark as Sent
            </Button>
          )}
          
          <Button
            variant="secondary"
            onClick={handleEdit}
          >
            Edit
          </Button>
          
          {invoice.balance > 0 && (
            <Button
              variant="success"
              onClick={handleRecordPayment}
            >
              Record Payment
            </Button>
          )}
        </div>
      </div>
      
      <Card className="p-6">
        <div className="flex justify-between">
          <div>
            <h2 className="text-lg font-semibold">Invoice Information</h2>
            <div className="mt-4 space-y-2">
              <div>
                <span className="font-medium">Status:</span>{' '}
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  invoice.status === 'Paid' ? 'bg-green-100 text-green-800' :
                  invoice.status === 'Overdue' ? 'bg-red-100 text-red-800' :
                  invoice.status === 'Draft' ? 'bg-gray-100 text-gray-800' :
                  invoice.status === 'Sent' ? 'bg-blue-100 text-blue-800' :
                  invoice.status === 'PartiallyPaid' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {invoice.status}
                </span>
              </div>
              <div><span className="font-medium">Issued Date:</span> {formatDate(invoice.issuedAt)}</div>
              {invoice.dueDate && (
                <div><span className="font-medium">Due Date:</span> {formatDate(invoice.dueDate)}</div>
              )}
              {invoice.sentAt && (
                <div><span className="font-medium">Sent Date:</span> {formatDate(invoice.sentAt)}</div>
              )}
              {invoice.paidAt && (
                <div><span className="font-medium">Paid Date:</span> {formatDate(invoice.paidAt)}</div>
              )}
              {invoice.job && (
                <div>
                  <span className="font-medium">Job:</span>{' '}
                  <a 
                    href={`/jobs/${invoice.job.id}`} 
                    className="text-blue-600 hover:text-blue-800"
                  >
                    {invoice.job.title || `#${invoice.job.id}`}
                  </a>
                </div>
              )}
            </div>
          </div>
          
          <div className="text-right">
            <h2 className="text-lg font-semibold">Client Information</h2>
            <div className="mt-4 space-y-2">
              <div>
                <a 
                  href={`/clients/${invoice.client.id}`} 
                  className="text-blue-600 hover:text-blue-800 font-medium"
                >
                  {invoice.client.name}
                </a>
              </div>
              {invoice.client.email && <div>{invoice.client.email}</div>}
              {invoice.client.phone && <div>{invoice.client.phone}</div>}
              {invoice.client.address && (
                <div>
                  <div>{invoice.client.address}</div>
                  <div>
                    {[
                      invoice.client.city,
                      invoice.client.state,
                      invoice.client.zipCode
                    ].filter(Boolean).join(', ')}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>
      
      <Card className="p-6">
        <h2 className="text-lg font-semibold mb-4">Invoice Items</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Item
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Description
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Quantity
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Price
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tax
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {item.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {item.description || '-'}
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
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                    {formatCurrency(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-50">
              <tr>
                <td colSpan={4} className="px-6 py-4 text-sm font-medium text-gray-900 text-right">
                  Subtotal:
                </td>
                <td colSpan={2} className="px-6 py-4 text-sm font-medium text-gray-900 text-right">
                  {formatCurrency(invoice.subtotal)}
                </td>
              </tr>
              <tr>
                <td colSpan={4} className="px-6 py-4 text-sm font-medium text-gray-900 text-right">
                  Tax:
                </td>
                <td colSpan={2} className="px-6 py-4 text-sm font-medium text-gray-900 text-right">
                  {formatCurrency(invoice.tax)}
                </td>
              </tr>
              <tr>
                <td colSpan={4} className="px-6 py-4 text-sm font-bold text-gray-900 text-right">
                  Total:
                </td>
                <td colSpan={2} className="px-6 py-4 text-sm font-bold text-gray-900 text-right">
                  {formatCurrency(invoice.total)}
                </td>
              </tr>
              {invoice.payments.length > 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-sm font-medium text-gray-900 text-right">
                    Amount Paid:
                  </td>
                  <td colSpan={2} className="px-6 py-4 text-sm font-medium text-green-600 text-right">
                    {formatCurrency(invoice.total - invoice.balance)}
                  </td>
                </tr>
              )}
              <tr>
                <td colSpan={4} className="px-6 py-4 text-sm font-bold text-gray-900 text-right">
                  Balance Due:
                </td>
                <td colSpan={2} className="px-6 py-4 text-sm font-bold text-red-600 text-right">
                  {formatCurrency(invoice.balance)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
      
      {invoice.payments.length > 0 && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-4">Payment History</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Method
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Collected By
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {invoice.payments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(payment.paymentDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {payment.paymentMethod}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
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
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                      {formatCurrency(payment.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      
      {invoice.notes && (
        <Card className="p-6">
          <h2 className="text-lg font-semibold mb-2">Notes</h2>
          <p className="text-gray-700 whitespace-pre-wrap">{invoice.notes}</p>
        </Card>
      )}
    </div>
  );
};

export default InvoiceView;
