import React, { useState } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, Input, LoadingSpinner } from '../../components';
import { toast } from 'react-toastify';
import { api } from '../../utils/apiConfig';

interface EmailData {
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  message: string;
  attachPdf: boolean;
  sendCopy: boolean;
}

const InvoiceEmail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();
  const [loading, setLoading] = useState(false);
  const [invoice, setInvoice] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [emailData, setEmailData] = useState<EmailData>({
    to: '',
    cc: '',
    bcc: '',
    subject: '',
    message: '',
    attachPdf: true,
    sendCopy: false
  });
  // Fetch invoice data
  React.useEffect(() => {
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
      try {
        const response = await api.get(`/invoices/${invoiceId}`);
        setInvoice(response.data);
        
        // Pre-populate email data
        if (response.data?.client?.email) {
          setEmailData(prev => ({
            ...prev,
            to: response.data.client.email,
            subject: `Invoice #${response.data.invoiceNumber} from ${response.data.company?.name || 'Our Company'}`,
            message: `Dear ${response.data.client.name},\n\nPlease find attached your invoice #${response.data.invoiceNumber} for ${response.data.total.toFixed(2)} due on ${new Date(response.data.dueDate).toLocaleDateString()}.\n\nYou can view your invoice and make a payment online by clicking the link below:\n\n[View Invoice Online]\n\nThank you for your business!\n\n${response.data.company?.name || 'Our Company'}`
          }));
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load invoice');
        toast.error('Error loading invoice');
      } finally {
        setLoading(false);
      }
    };
    
    fetchInvoice();
  }, [id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setEmailData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setEmailData(prev => ({ ...prev, [name]: checked }));
  };
  const handleSendEmail = async () => {
    if (!id) {
      setError('Invoice ID is missing');
      return;
    }
    
    const invoiceId = parseInt(id);
    if (isNaN(invoiceId)) {
      setError('Invalid invoice ID');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      await api.post(`/invoices/${invoiceId}/email`, emailData);
      toast.success('Invoice sent successfully');
      history.push(`/invoices/${invoiceId}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send email');
      toast.error('Error sending invoice');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !invoice) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Email Invoice #{invoice?.invoiceNumber}</h1>
        <Button 
          variant="secondary" 
          onClick={() => history.push(`/invoices/${id}`)}
        >
          Back to Invoice
        </Button>
      </div>
      
      {error && (
        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4">
          <p>{error}</p>
        </div>
      )}
      
      <Card className="p-6">
        <div className="space-y-4">
          <div>
            <Input
              label="To"
              name="to"
              type="email"
              value={emailData.to}
              onChange={handleInputChange}
              required
            />
          </div>
          
          <div>
            <Input
              label="CC"
              name="cc"
              type="email"
              value={emailData.cc || ''}
              onChange={handleInputChange}
            />
            <p className="text-sm text-gray-500 mt-1">Separate multiple emails with commas</p>
          </div>
          
          <div>
            <Input
              label="BCC"
              name="bcc"
              type="email"
              value={emailData.bcc || ''}
              onChange={handleInputChange}
            />
            <p className="text-sm text-gray-500 mt-1">Separate multiple emails with commas</p>
          </div>
          
          <div>
            <Input
              label="Subject"
              name="subject"
              value={emailData.subject}
              onChange={handleInputChange}
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Message
            </label>
            <textarea
              name="message"
              value={emailData.message}
              onChange={handleInputChange}
              rows={8}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="attachPdf"
              name="attachPdf"
              checked={emailData.attachPdf}
              onChange={handleCheckboxChange}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="attachPdf" className="ml-2 block text-sm text-gray-900">
              Attach Invoice PDF
            </label>
          </div>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="sendCopy"
              name="sendCopy"
              checked={emailData.sendCopy}
              onChange={handleCheckboxChange}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="sendCopy" className="ml-2 block text-sm text-gray-900">
              Send me a copy
            </label>
          </div>
          
          <div className="pt-4">
            <Button
              variant="primary"
              onClick={handleSendEmail}
              disabled={loading}
              className="w-full"
            >
              {loading ? 'Sending...' : 'Send Invoice'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default InvoiceEmail;
