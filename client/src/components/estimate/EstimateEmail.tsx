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

const EstimateEmail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();
  const [loading, setLoading] = useState(false);
  const [estimate, setEstimate] = useState<any>(null);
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

  // Fetch estimate data
  React.useEffect(() => {
    const fetchEstimate = async () => {
      if (!id) {
        setError('Estimate ID is missing. Please select a valid estimate.');
        setLoading(false);
        return;
      }
      
      // Ensure the ID is a valid number
      const estimateId = parseInt(id);
      if (isNaN(estimateId)) {
        setError('Invalid estimate ID. Please select a valid estimate.');
        setLoading(false);
        return;
      }
      
      setLoading(true);
      try {
        const response = await api.get(`/estimates/${estimateId}`);
        setEstimate(response.data);
        
        // Pre-populate email data
        if (response.data?.client?.email) {
          setEmailData(prev => ({
            ...prev,
            to: response.data.client.email,
            subject: `Estimate #${response.data.id} from ${response.data.company?.name || 'Our Company'}`,
            message: `Dear ${response.data.client.name},\n\nPlease find attached your estimate #${response.data.id} for ${response.data.total.toFixed(2)}.\n\nWe look forward to working with you on this project. Please let us know if you have any questions or if you would like to proceed with this estimate.\n\nThank you for considering our services!\n\n${response.data.company?.name || 'Our Company'}`
          }));
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load estimate');
        toast.error('Error loading estimate');
      } finally {
        setLoading(false);
      }
    };
    
    fetchEstimate();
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
      setError('Estimate ID is missing');
      return;
    }
    
    const estimateId = parseInt(id);
    if (isNaN(estimateId)) {
      setError('Invalid estimate ID');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      await api.post(`/estimates/${estimateId}/email`, emailData);
      toast.success('Estimate sent successfully');
      history.push(`/estimates/${estimateId}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send email');
      toast.error('Error sending estimate');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !estimate) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Email Estimate #{estimate?.id}</h1>
        <Button 
          variant="secondary" 
          onClick={() => history.push(`/estimates/${id}`)}
        >
          Back to Estimate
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
              Attach Estimate PDF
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
              {loading ? 'Sending...' : 'Send Estimate'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default EstimateEmail;
