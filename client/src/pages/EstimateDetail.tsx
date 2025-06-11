import React, { useState, useEffect } from 'react';
import { useParams, useHistory, useLocation } from 'react-router-dom';
import { api } from '../utils/apiConfig';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Estimate, EstimateItem, Client, Job } from '../types/models';
import { EstimateStatus } from '../types/estimate';
import { APIError } from '../utils/apiTypes';
import { formatCurrency } from '../utils/formatters';
import PricebookSelector from '../components/PricebookSelector';

// Interface for estimate item in the form
interface EstimateItemForm {
  id?: number;
  name: string;
  description: string | null;
  quantity: number;
  price: number;
  tax: number;
  amount?: number; // calculated field (quantity * price)
  pricebookItemId?: number | null;
}

const EstimateDetail: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const history = useHistory();
  const location = useLocation();
  
  // Determine if this is a new estimate by checking the path or if id is undefined/new
  const isNewEstimate = location.pathname === '/estimates/new' || id === 'new' || !id;
  const [isNew, setIsNew] = useState(isNewEstimate);
    // State
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<EstimateStatus>(EstimateStatus.Unsent);
  const [termsAndConditions, setTermsAndConditions] = useState('');
  const [items, setItems] = useState<EstimateItemForm[]>([]);
  const [notes, setNotes] = useState('');
  const [defaultTaxRate, setDefaultTaxRate] = useState<number>(7.0); // Default until loaded from API
  
  // Financial calculations
  const [subtotal, setSubtotal] = useState(0);
  const [taxAmount, setTaxAmount] = useState(0);
  const [total, setTotal] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [deposit, setDeposit] = useState(0);
  const [laborCost, setLaborCost] = useState(0);
  const [itemCost, setItemCost] = useState(0);
  
  // Modal states
  const [isClientSelectModalOpen, setIsClientSelectModalOpen] = useState(false);
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [isPricebookModalOpen, setIsPricebookModalOpen] = useState(false);
  const [isSyncJobModalOpen, setIsSyncJobModalOpen] = useState(false);
  const [currentItemIndex, setCurrentItemIndex] = useState<number | null>(null);
  const [currentItem, setCurrentItem] = useState<EstimateItemForm | null>(null);
  
  // Initialize new item form
  const newItemTemplate: EstimateItemForm = {
    name: '',
    description: null,
    quantity: 1,
    price: 0,
    tax: 0
  };  // Fetch data on component mount
  useEffect(() => {
    fetchClients();
    fetchDefaultTaxRate();
    if (!isNew && id) {
      fetchEstimate();
    } else {
      setIsLoading(false);
      // Initialize with empty estimate
      setTitle('');
      setDescription('');
      setStatus(EstimateStatus.Unsent);
      setTermsAndConditions('');
      setItems([]);
      setNotes('');
    }
  }, [id, isNew]);
  // Handle URL parameters for pre-populating client when creating a new estimate
  useEffect(() => {
    if (isNew && location.search) {
      const searchParams = new URLSearchParams(location.search);
      const clientId = searchParams.get('clientId');
      
      if (clientId && !isNaN(Number(clientId))) {
        setSelectedClient(Number(clientId));
      }
    }
  }, [isNew, location.search]);

  // Calculate financials whenever items change
  useEffect(() => {
    calculateTotals();
  }, [items, discount]);

  // Fetch clients from API
  const fetchClients = async () => {
    try {
      const response = await api.get('/clients');
      if (response.data && response.data.data) {
        setClients(response.data.data);
      } else {
        setClients(response.data || []);
      }
    } catch (err) {
      console.error('Error fetching clients:', err);
      setError('Failed to load clients');
    }
  };

  // Fetch default tax rate from API
  const fetchDefaultTaxRate = async () => {
    try {
      const response = await api.get('/tax-rates');
      if (response.data && response.data.data) {
        const taxRates = response.data.data;
        const defaultRate = taxRates.find((rate: any) => rate.isDefault);
        if (defaultRate) {
          setDefaultTaxRate(defaultRate.rate);
        }
      }
    } catch (err) {
      console.error('Error fetching default tax rate:', err);
      // Keep using the fallback default tax rate
    }
  };

  // Fetch estimate data from API
  const fetchEstimate = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await api.get(`/estimates/${id}`);
      const estimateData = response.data;
      
      setEstimate(estimateData);
      setTitle(estimateData.title);
      setDescription(estimateData.description || '');
      setSelectedClient(estimateData.clientId);
      setStatus(estimateData.status);
      setTermsAndConditions(estimateData.termsAndConditions || '');
      setNotes(''); // Notes might be stored differently
        // Process items
      if (estimateData.items && Array.isArray(estimateData.items)) {
        const formattedItems = estimateData.items.map((item: any) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          quantity: item.quantity,
          price: item.price,
          tax: item.tax,
          pricebookItemId: item.pricebookItemId
        }));
        setItems(formattedItems);
      }
      
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to load estimate');
      console.error('Error fetching estimate:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate financial totals
  const calculateTotals = () => {
    // Calculate subtotal (sum of price * quantity for all items)
    const calculatedSubtotal = items.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
    setSubtotal(calculatedSubtotal);
    
    // Calculate tax amount (sum of item tax amounts)
    const calculatedTaxAmount = items.reduce((sum, item) => {
      const itemTotal = item.price * item.quantity;
      const itemTaxAmount = (item.tax * itemTotal) / 100;
      return sum + itemTaxAmount;
    }, 0);
    setTaxAmount(calculatedTaxAmount);
    
    // Calculate total
    const calculatedTotal = calculatedSubtotal + calculatedTaxAmount - discount;
    setTotal(calculatedTotal);
  };
  // Handle adding a new item
  const handleAddItem = () => {
    setCurrentItem({
      ...newItemTemplate,
      tax: defaultTaxRate // Use the default tax rate
    });
    setCurrentItemIndex(null);
    setIsAddItemModalOpen(true);
  };

  // Handle editing an existing item
  const handleEditItem = (index: number) => {
    setCurrentItem({...items[index]});
    setCurrentItemIndex(index);
    setIsAddItemModalOpen(true);
  };

  // Handle deleting an item
  const handleDeleteItem = (index: number) => {
    const newItems = [...items];
    newItems.splice(index, 1);
    setItems(newItems);
  };

  // Save item from modal
  const saveItem = () => {
    if (!currentItem) return;
    
    const newItems = [...items];
    
    if (currentItemIndex !== null) {
      // Edit existing item
      newItems[currentItemIndex] = currentItem;
    } else {
      // Add new item
      newItems.push(currentItem);
    }
    
    setItems(newItems);
    setIsAddItemModalOpen(false);
    setCurrentItem(null);
    setCurrentItemIndex(null);
  };

  // Handle the form submission
  const handleSubmit = async () => {
    if (!selectedClient) {
      setError('Please select a client');
      return;
    }
    
    // No longer enforcing the requirement for items
    // The user can save an estimate with no items
    
    // Prepare data for API
    const payload = {
      title,
      description,
      clientId: selectedClient,
      status,
      termsAndConditions,
      items: items.map(item => ({
        id: item.id, // Will be ignored for new items
        name: item.name,
        description: item.description,
        quantity: item.quantity,
        price: item.price,
        tax: item.tax,
        pricebookItemId: item.pricebookItemId
      }))
    };
      try {
      let response;
      if (isNew) {
        response = await api.post('/estimates', payload);
        // Update the URL to the new estimate ID without redirecting
        const newEstimateId = response.data.id;
        // Update the URL without full page refresh
        history.replace(`/estimates/${newEstimateId}`);
        // Update local state to reflect we're no longer on a new estimate
        setIsNew(false);
      } else {
        response = await api.put(`/estimates/${id}`, payload);
      }
        // Show success message
      setSuccess('Estimate saved successfully');
      
      // Clear success message after a few seconds
      setTimeout(() => {
        setSuccess(null);
      }, 5000);
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to save estimate');
      console.error('Error saving estimate:', err);
    }
  };

  // Sync estimate to job
  const syncToJob = async () => {
    if (!id || isNew) {
      setError('Cannot sync a new estimate. Please save it first.');
      return;
    }
    
    if (estimate?.status !== 'Approved') {
      setError('Only approved estimates can be converted to jobs.');
      return;
    }
    
    try {
      await api.post(`/estimates/${id}/convert`);
      history.push('/jobs');
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to convert estimate to job');
      console.error('Error converting estimate:', err);
    }
  };

  // Handle client selection
  const selectClient = (clientId: number) => {
    setSelectedClient(clientId);
    setIsClientSelectModalOpen(false);
  };

  // Handle item form changes
  const handleItemChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (!currentItem) return;
    
    const { name, value } = e.target;
    
    // Handle numeric fields
    if (name === 'quantity' || name === 'price' || name === 'tax') {
      setCurrentItem({
        ...currentItem,
        [name]: parseFloat(value) || 0
      });
    } else {
      setCurrentItem({
        ...currentItem,
        [name]: value
      });
    }
  };
  // Handle selecting item from pricebook
  const handlePricebookSelection = (pricebookItem: any) => {
    // Create a new estimate item from pricebook item
    const newItem: EstimateItemForm = {
      name: pricebookItem.name,
      description: pricebookItem.description || null,
      quantity: 1,
      price: pricebookItem.price,
      tax: pricebookItem.isTaxable ? defaultTaxRate : 0, // Use default tax rate if taxable
      pricebookItemId: pricebookItem.id
    };
    
    // Add to items array
    setItems([...items, newItem]);
    setIsPricebookModalOpen(false);
  };

  // Get client name by ID
  const getClientName = (clientId: number): string => {
    const client = clients.find(c => c.id === clientId);
    return client ? client.name : 'Unknown Client';
  };
  // Get estimate number
  const getEstimateNumber = (): string => {
    if (!id || isNew) return 'New Estimate';
    const prefix = Math.floor(parseInt(id) / 100) * 100;
    return `Estimate #${prefix}-${parseInt(id) % 100}`;
  };

  // Handle email navigation
  const handleEmail = () => {
    if (!id || isNew) {
      setError('Please save the estimate first before sending email');
      return;
    }
    history.push(`/estimates/${id}/email`);
  };

  // Handle PDF download
  const handleDownloadPDF = async () => {
    if (!id || isNew) {
      setError('Please save the estimate first before downloading PDF');
      return;
    }
    
    try {
      const estimateId = parseInt(id);
      if (isNaN(estimateId)) {
        setError('Invalid estimate ID');
        return;
      }
      
      // Use axios to make authenticated request for PDF blob
      const response = await api.get(`/estimates/${estimateId}/pdf`, {
        responseType: 'blob'
      });
      
      // Create blob and download link
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Estimate-${estimateId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Error downloading PDF');
      console.error('PDF download error:', err);
    }
  };
  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-blue-700 animate-pulse-custom">Loading estimate data...</p>
        </div>
      </div>
    );
  }  return (
    <div className="p-6 pb-24 bg-gray-50 animate-fadeIn min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-all hover:shadow-md">
        <div>
          <h1 className="text-2xl font-bold text-blue-700 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            {getEstimateNumber()}
          </h1>
          {!isNew && (
            <div className="mt-2 flex items-center">
              <span className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center
                ${status === EstimateStatus.Unsent ? 'bg-gray-100 text-gray-800' : ''} 
                ${status === EstimateStatus.Pending ? 'bg-amber-100 text-amber-800' : ''}
                ${status === EstimateStatus.Approved ? 'bg-emerald-100 text-emerald-800' : ''}
                ${status === EstimateStatus.Declined ? 'bg-red-100 text-red-800' : ''}
                ${status === EstimateStatus.Won ? 'bg-blue-100 text-blue-800' : ''}
                ${status === EstimateStatus.Archived ? 'bg-gray-300 text-gray-600' : ''}
              `}>
                <span className={`w-2 h-2 rounded-full mr-1.5
                  ${status === EstimateStatus.Unsent ? 'bg-gray-500' : ''} 
                  ${status === EstimateStatus.Pending ? 'bg-amber-500' : ''}
                  ${status === EstimateStatus.Approved ? 'bg-emerald-500' : ''}
                  ${status === EstimateStatus.Declined ? 'bg-red-500' : ''}
                  ${status === EstimateStatus.Won ? 'bg-blue-500' : ''}
                  ${status === EstimateStatus.Archived ? 'bg-gray-600' : ''}
                `}></span>
                {status}              </span>
            </div>
          )}
        </div>
      </div>      {/* Action Buttons */}
      {!isNew && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={handleDownloadPDF}
              className="flex items-center"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download PDF
            </Button>

            <Button
              variant="primary"
              onClick={handleEmail}
              className="flex items-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              Send Email
            </Button>
          </div>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="mb-5 p-4 bg-red-50 border border-red-100 rounded-lg text-red-700 animate-fadeIn shadow-sm">
          <div className="flex items-center">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center mr-4 flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-red-800">An error occurred</h3>
              <p className="text-red-700 mt-1">{error}</p>
            </div>
            <button 
              onClick={() => setError(null)} 
              className="ml-auto text-red-400 hover:text-red-600 focus:outline-none p-1 rounded-full hover:bg-red-100 transition-colors"
              aria-label="Dismiss error"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
      
      {/* Success message */}
      {success && (
        <div className="mb-5 p-4 bg-green-50 border border-green-100 rounded-lg text-green-700 animate-fadeIn shadow-sm">
          <div className="flex items-center">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mr-4 flex-shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-green-800">Success</h3>
              <p className="text-green-700 mt-1">{success}</p>
            </div>
            <button 
              onClick={() => setSuccess(null)} 
              className="ml-auto text-green-400 hover:text-green-600 focus:outline-none p-1 rounded-full hover:bg-green-100 transition-colors"
              aria-label="Dismiss success message"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Main content */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden transition-all hover:shadow-md">
            {/* Top info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 border-b border-gray-200">
              {/* Description */}
              <div className="relative">
                <h3 className="text-sm font-semibold text-blue-700 uppercase tracking-wide mb-3 flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Description
                </h3>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Estimate title"
                  className="mb-3 border-gray-300 focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50 transition-all"
                />
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Description"
                  className="w-full form-textarea rounded-md border-gray-300 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 text-gray-700 transition-all"
                  rows={2}
                />
                <div className="text-xs text-blue-600 cursor-pointer mt-2 hover:text-blue-800 flex items-center transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Add Additional Field
                </div>
              </div>              {/* Client details */}
              <div>
                <h3 className="text-sm font-semibold text-blue-700 uppercase tracking-wide mb-3 flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Client details
                </h3>
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 hover:border-blue-200 transition-all">
                  <div className="font-medium text-gray-800 flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    {selectedClient ? getClientName(selectedClient) : 'Select client'}
                  </div>
                  {/* Display client info if selected */}
                  {selectedClient ? (
                    <div className="text-sm text-gray-600 mt-3 ml-7 space-y-1.5">
                      <div className="flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        {clients.find(c => c.id === selectedClient)?.email || 'No email'}
                      </div>
                      <div className="flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        {clients.find(c => c.id === selectedClient)?.phone || 'No phone'}
                      </div>
                      <div className="mt-3 pt-2 border-t border-gray-200">
                        <button
                          type="button"
                          onClick={() => setIsClientSelectModalOpen(true)}
                          className="text-blue-600 hover:text-blue-800 text-sm flex items-center transition-colors"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                          Change
                        </button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="mt-3 w-full flex items-center justify-center bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 transition-all"
                      onClick={() => setIsClientSelectModalOpen(true)}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Select Client
                    </Button>
                  )}
                </div>
              </div>              {/* Service address */}
              <div>
                <h3 className="text-sm font-semibold text-blue-700 uppercase tracking-wide mb-3 flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Service address
                </h3>
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 hover:border-blue-200 transition-all flex flex-col">
                  <div className="font-medium text-gray-800 flex items-center mb-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-blue-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Location
                  </div>
                  <div className="text-sm text-gray-600 ml-7">
                    {(clients.find(c => c.id === selectedClient)?.address) ? (
                      <span className="text-gray-800">{clients.find(c => c.id === selectedClient)?.address}</span>
                    ) : (
                      <span className="text-gray-500 italic">No address available</span>
                    )}
                    <div className="mt-3 pt-2 border-t border-gray-200">
                      <button
                        type="button"
                        onClick={() => setIsClientSelectModalOpen(true)}
                        className="text-blue-600 hover:text-blue-800 text-sm flex items-center transition-colors"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                        Edit Address
                      </button>
                    </div>
                  </div>
                </div>
              </div></div>            {/* Items section */}
            <div id="items-section" className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-sm font-semibold text-blue-700 uppercase tracking-wide flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  Items (Optional)
                </h3>
                <div className="flex space-x-3">
                  <Button
                    size="sm"
                    onClick={() => {
                      setCurrentItem({ ...newItemTemplate });
                      setCurrentItemIndex(null);
                      setIsAddItemModalOpen(true);
                    }}
                    className="flex items-center bg-blue-600 hover:bg-blue-700 shadow-sm transition-all"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Add Item
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="flex items-center bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 shadow-sm transition-all"
                    onClick={() => setIsPricebookModalOpen(true)}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    From Pricebook
                  </Button>
                </div>
              </div>

              {/* Table of items */}
              <div className="overflow-x-auto rounded-lg border border-gray-200 mb-4">
                <table className="min-w-full divide-y divide-gray-200 table-fixed">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-2/5">
                        Description
                      </th>
                      <th scope="col" className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                        Qty
                      </th>
                      <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-1/8">
                        Price
                      </th>
                      <th scope="col" className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-1/8">
                        Cost
                      </th>
                      <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-1/8">
                        Total
                      </th>
                      <th scope="col" className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-1/12">
                        Tax
                      </th>
                      <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-1/8">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {items.length === 0 ? (                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-sm text-gray-500 bg-gray-50">
                          <div className="flex flex-col items-center justify-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                            <p className="text-gray-500 mb-2">No items added to this estimate</p>
                            <p className="text-gray-400 text-sm mb-4">You can save the estimate without items or add items now</p>
                            <button
                              type="button"
                              onClick={() => {
                                setCurrentItem({ ...newItemTemplate });
                                setCurrentItemIndex(null);
                                setIsAddItemModalOpen(true);
                              }}
                              className="inline-flex items-center px-4 py-2 border border-blue-400 text-sm font-medium rounded-md text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all shadow-sm"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                              </svg>
                              Add First Item
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      items.map((item, index) => (
                        <tr 
                          key={index} 
                          className="hover:bg-blue-50 transition-colors duration-150 animate-fadeIn"
                          style={{ animationDelay: `${index * 0.05}s` }}
                        >
                          <td className="px-4 py-4 border-t border-gray-200">
                            <div className="font-medium text-gray-900">{item.name}</div>
                            <div className="text-sm text-gray-500 mt-1">{item.description}</div>
                          </td>
                          <td className="px-4 py-4 border-t border-gray-200 text-center">
                            <span className="font-medium text-gray-700 bg-gray-100 px-3 py-1 rounded-full">{item.quantity}</span>
                          </td>
                          <td className="px-4 py-4 border-t border-gray-200 text-right">
                            <span className="font-medium">{formatCurrency(item.price)}</span>
                          </td>
                          <td className="px-4 py-4 border-t border-gray-200 text-center">
                            <span className="text-gray-600">{formatCurrency(0)}</span> {/* Placeholder for cost */}
                          </td>
                          <td className="px-4 py-4 border-t border-gray-200 text-right font-medium text-gray-900">
                            {formatCurrency(item.quantity * item.price)}
                          </td>
                          <td className="px-4 py-4 border-t border-gray-200 text-center">
                            {item.tax > 0 ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                {item.tax}%
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                                No
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-4 border-t border-gray-200 text-right text-sm font-medium">
                            <div className="flex justify-end space-x-3">
                              <button
                                type="button"
                                onClick={() => handleEditItem(index)}
                                className="text-blue-600 hover:text-blue-800 flex items-center transition-colors"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(index)}
                                className="text-red-600 hover:text-red-800 flex items-center transition-colors"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>          {/* Notes */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 transition-all hover:shadow-md">
            <div className="flex items-center mb-4">
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center mr-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <h3 className="text-sm font-semibold text-blue-700 uppercase tracking-wide">Notes</h3>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes about this estimate (internal use only, not visible to client)"
              className="w-full form-textarea rounded-lg border-gray-300 py-3 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 text-gray-700 transition-all"
              rows={3}
            />
          </div>

          {/* Terms and Conditions */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 transition-all hover:shadow-md">
            <div className="flex items-center mb-4">
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center mr-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-sm font-semibold text-blue-700 uppercase tracking-wide">Terms and Conditions</h3>
            </div>
            <textarea
              value={termsAndConditions}
              onChange={(e) => setTermsAndConditions(e.target.value)}
              placeholder="Add terms and conditions for this estimate (visible to client)"
              className="w-full form-textarea rounded-lg border-gray-300 py-3 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 text-gray-700 transition-all"
              rows={3}
            />
          </div>
        </div>        {/* Sidebar */}
        <div>          <div className="bg-white rounded-xl shadow-sm border border-gray-200 sticky top-6 overflow-hidden">
            {/* Status section with colored header */}
            <div className="bg-gradient-to-r from-blue-500/80 to-blue-600/80 p-4">
              <h3 className="text-white font-medium text-sm uppercase tracking-wider mb-2">Estimate Status</h3>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EstimateStatus)}
                className="w-full form-select rounded-md border-0 bg-white/95 backdrop-blur-sm text-blue-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-1 focus:bg-white shadow-sm"
              >
                {Object.values(EstimateStatus).map(statusOption => (
                  <option key={statusOption} value={statusOption}>
                    {statusOption}
                  </option>
                ))}
              </select>
            </div>

            {/* Sync to Job button */}            <div className="p-4 border-b border-gray-200">
              <div title={isNew ? "Save estimate first to sync" : estimate?.status !== 'Approved' ? "Only approved estimates can be converted to jobs" : "Convert to job"}>
                <Button
                  variant="secondary"
                  className={`w-full flex items-center justify-center py-2.5 ${
                    isNew || estimate?.status !== 'Approved'
                      ? "bg-gray-100 text-gray-500 border-gray-200" 
                      : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                  }`}
                  onClick={() => setIsSyncJobModalOpen(true)}
                  disabled={isNew || estimate?.status !== 'Approved'}
                >                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                {isNew ? "Save estimate first to sync" : estimate?.status !== 'Approved' ? "Requires Approved Status" : "Sync to Job"}
              </Button>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="p-4">
              <h3 className="text-blue-700 font-medium text-sm uppercase tracking-wider mb-3 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                Financial Summary
              </h3>
              
              <div className="space-y-3 rounded-lg border border-gray-200 overflow-hidden">
                {/* Subtotal */}
                <div className="flex justify-between items-center p-3 bg-gray-50">
                  <span className="text-sm text-gray-700 font-medium flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Subtotal
                  </span>
                  <span className="text-sm font-semibold bg-blue-50 text-blue-700 px-2 py-1 rounded-md">{formatCurrency(subtotal)}</span>
                </div>
                
                {/* Discount */}
                <div className="flex justify-between items-center px-3 py-2.5">
                  <span className="text-sm text-gray-700 font-medium flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Discount
                  </span>
                  <div className="flex items-center">
                    <Input
                      type="number"
                      value={discount === 0 ? '' : discount}
                      onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-24 text-right border-blue-200 focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                    />
                  </div>
                </div>
                
                {/* Tax */}
                <div className="flex justify-between items-center px-3 py-2.5 bg-gray-50">
                  <span className="text-sm text-gray-700 font-medium flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    Tax
                  </span>
                  <span className="text-sm font-semibold bg-blue-50 text-blue-700 px-2 py-1 rounded-md">{formatCurrency(taxAmount)}</span>                </div>
                
                {/* Total */}
                <div className="p-3 bg-blue-500/80 flex justify-between items-center">
                  <span className="font-medium text-white">Total</span>
                  <span className="font-bold text-lg text-white">{formatCurrency(total)}</span>
                </div>
              </div>
              
              {/* Cost Details */}
              <h4 className="text-blue-700 font-medium text-xs uppercase tracking-wider mt-6 mb-3 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                Cost Details
              </h4>
              
              <div className="space-y-3 rounded-lg border border-gray-200 overflow-hidden">
                {/* Item cost */}
                <div className="flex justify-between items-center px-3 py-2.5">
                  <span className="text-sm text-gray-700 flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                    Item cost
                  </span>
                  <Input
                    type="number"
                    value={itemCost === 0 ? '' : itemCost}
                    onChange={(e) => setItemCost(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-24 text-right border-blue-200 focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                  />
                </div>
                
                {/* Deposit */}
                <div className="flex justify-between items-center px-3 py-2.5 bg-gray-50">
                  <span className="text-sm text-gray-700 flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    Deposit
                  </span>
                  <div className="flex items-center">
                    <Input
                      type="number"
                      value={deposit === 0 ? '' : deposit}
                      onChange={(e) => setDeposit(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-24 text-right border-blue-200 focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                    />
                    <span className="ml-1 text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">{((deposit / total) * 100).toFixed(2)}%</span>
                  </div>
                </div>
                
                {/* Labor cost */}
                <div className="flex justify-between items-center px-3 py-2.5">
                  <span className="text-sm text-gray-700 flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Labor cost
                  </span>
                  <div className="flex items-center">
                    <Input
                      type="number"
                      value={laborCost === 0 ? '' : laborCost}
                      onChange={(e) => setLaborCost(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-24 text-right border-blue-200 focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                    />
                    <button 
                      type="button" 
                      className="ml-1 text-gray-400 hover:text-blue-600 focus:outline-none" 
                      title="More information about labor costs"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
                
                {/* Profit */}
                <div className="flex justify-between items-center px-3 py-2.5 bg-gray-50">
                  <span className="text-sm text-gray-700 font-medium flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                    Profit
                  </span>
                  <span className="text-sm font-semibold bg-green-50 text-green-700 px-2 py-1 rounded-md">
                    {formatCurrency(total - itemCost - laborCost)}
                  </span>
                </div>
                
                {/* Profit Margin */}
                <div className="flex justify-between items-center px-3 py-2.5">
                  <span className="text-sm text-gray-700 font-medium flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
                    </svg>
                    Margin
                  </span>
                  <span className="text-sm font-semibold bg-blue-50 text-blue-700 px-2 py-1 rounded-md">
                    {total > 0 ? ((total - itemCost - laborCost) / total * 100).toFixed(2) : 0}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Client Selection Modal */}
      {isClientSelectModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 animate-fadeIn">
          <div 
            className="bg-white rounded-xl shadow-xl p-0 w-full max-w-2xl max-h-[80vh] overflow-hidden transition-all duration-300 transform animate-scaleIn"
            style={{boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'}}          >
            {/* Modal header with blue gradient */}
            <div className="bg-gradient-to-r from-blue-500/80 to-blue-600/80 p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-white flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Select Client
              </h2>
              <button
                type="button"
                onClick={() => setIsClientSelectModalOpen(false)}
                className="text-white hover:text-blue-100 focus:outline-none transition-colors duration-200"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6">
              {/* Search input with icon */}
              <div className="relative mb-6">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <Input
                  type="text"
                  placeholder="Search clients by name, email or phone..."
                  className="w-full pl-10 pr-4 py-2 border-gray-300 focus:ring-blue-500 focus:border-blue-500 rounded-lg transition-all duration-200"
                />
              </div>
              
              <div className="max-h-96 overflow-y-auto rounded-lg border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-blue-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-blue-700 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-blue-700 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-blue-700 uppercase tracking-wider">
                        Phone
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {clients.map(client => (
                      <tr 
                        key={client.id}
                        onClick={() => selectClient(client.id)}
                        className="cursor-pointer transition-colors duration-150 hover:bg-blue-50"
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-medium text-gray-900">{client.name}</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="text-sm text-gray-500">{client.email || 'No email'}</div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="text-sm text-gray-500">{client.phone || 'No phone'}</div>
                        </td>
                      </tr>
                    ))}
                    {clients.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                          <div className="flex flex-col items-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                            <div className="text-lg font-medium text-gray-600">No clients found</div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            
            {/* Modal footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between">
              <Button
                variant="secondary"
                className="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                onClick={() => setIsClientSelectModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => history.push('/clients/new')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                New Client
              </Button>
            </div>
          </div>
        </div>
      )}      {/* Add/Edit Item Modal */}
      {isAddItemModalOpen && currentItem && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-xl p-0 w-full max-w-lg overflow-hidden transform animate-scaleIn">
            {/* Modal header with blue gradient */}
            <div className="bg-gradient-to-r from-blue-500/80 to-blue-600/80 p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-white flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  {currentItemIndex !== null ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  )}
                </svg>
                {currentItemIndex !== null ? 'Edit Item' : 'Add New Item'}
              </h2>
              <button
                type="button"
                onClick={() => setIsAddItemModalOpen(false)}
                className="text-white hover:text-blue-100 focus:outline-none transition-colors duration-200"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6">
              <div className="space-y-5">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 mb-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                      </svg>
                      Item Name*
                    </label>
                    <Input
                      name="name"
                      value={currentItem.name}
                      onChange={handleItemChange}
                      placeholder="Enter item name"
                      className="w-full border-blue-200 focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                      required
                    />
                  </div>
                  
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                      </svg>
                      Description
                    </label>
                    <textarea
                      name="description"
                      value={currentItem.description || ''}
                      onChange={handleItemChange}
                      placeholder="Enter item description"
                      className="w-full form-textarea rounded-md border-blue-200 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-500 text-gray-700"
                      rows={3}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-5">
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                      </svg>
                      Quantity*
                    </label>
                    <Input
                      type="number"
                      name="quantity"
                      value={currentItem.quantity}
                      onChange={handleItemChange}
                      min="1"
                      step="1"
                      className="w-full border-blue-200 focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50 text-center font-medium"
                      required
                    />
                  </div>
                  
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                      </svg>
                      Price*
                    </label>
                    <Input
                      type="number"
                      name="price"
                      value={currentItem.price}
                      onChange={handleItemChange}
                      min="0"
                      step="0.01"
                      className="w-full border-blue-200 focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50 text-center font-medium"
                      required
                    />
                  </div>
                  
                  <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      Tax (%)
                   
                    </label>
                    <Input
                      type="number"
                      name="tax"
                      value={currentItem.tax}
                      onChange={handleItemChange}
                      min="0"
                      step="0.01"
                      className="w-full border-blue-200 focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50 text-center font-medium"
                    />
                  </div>
                </div>
                
                {/* Amount preview */}
                {(currentItem.price > 0 || currentItem.quantity > 0) && (
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 mt-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">Subtotal:</span>
                      <span className="font-medium">{formatCurrency(currentItem.price * currentItem.quantity)}</span>
                    </div>
                    {currentItem.tax > 0 && (
                      <>
                        <div className="flex justify-between items-center mt-2">
                          <span className="text-sm font-medium text-gray-700">Tax ({currentItem.tax}%):</span>
                          <span className="font-medium">{formatCurrency((currentItem.price * currentItem.quantity * currentItem.tax) / 100)}</span>
                        </div>
                        <div className="flex justify-between items-center mt-2 pt-2 border-t border-blue-200">
                          <span className="text-sm font-bold text-gray-700">Total:</span>
                          <span className="font-bold">{formatCurrency(currentItem.price * currentItem.quantity * (1 + currentItem.tax / 100))}</span>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
            
            {/* Modal footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between">
              <Button 
                variant="secondary"
                className="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                onClick={() => setIsAddItemModalOpen(false)}
              >
                Cancel
              </Button>
              <Button 
                className="bg-blue-600 hover:bg-blue-700"
                onClick={saveItem}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  {currentItemIndex !== null ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  )}
                </svg>
                {currentItemIndex !== null ? 'Update Item' : 'Add Item'}
              </Button>
            </div>
          </div>
        </div>
      )}      {/* Sync to Job Modal */}
      {isSyncJobModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-xl p-0 w-full max-w-md overflow-hidden transform animate-scaleIn">
            {/* Modal header with blue gradient */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-4 flex justify-between items-center">
              <h2 className="text-xl font-bold text-white flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                Convert to Job
              </h2>
              <button
                type="button"
                onClick={() => setIsSyncJobModalOpen(false)}
                className="text-white hover:text-blue-100 focus:outline-none transition-colors duration-200"
              >
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6">
              <div className="flex items-center mb-5">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mr-4 flex-shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v2M7 7h10" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900 text-lg">Create Job from Estimate</h3>
                  <p className="text-gray-500 text-sm">This will create a new job with all the details from this estimate</p>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-5">
                <h4 className="font-medium text-blue-800 mb-2 flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                  </svg>
                  What will happen:
                </h4>
                <ul className="text-sm text-gray-700 space-y-2">
                  <li className="flex items-start">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500 mt-0.5 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    All items, notes, and client details will be copied to the new job
                  </li>
                  <li className="flex items-start">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500 mt-0.5 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    This estimate's status will be updated to "Won"
                  </li>
                  <li className="flex items-start">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500 mt-0.5 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    You'll be redirected to the new job after conversion
                  </li>
                </ul>
              </div>
            </div>
            
            {/* Modal footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between">
              <Button 
                variant="secondary"
                className="bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                onClick={() => setIsSyncJobModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => {
                  syncToJob();
                  setIsSyncJobModalOpen(false);
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Convert to Job
              </Button>
            </div>
          </div>        </div>
      )}      {/* Floating Save Button */}
      <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-30">
        <Button
          onClick={handleSubmit}
          className="px-8 py-4 bg-blue-600 hover:bg-blue-700 transition-all shadow-xl focus:ring-2 focus:ring-blue-300 focus:ring-offset-2 flex items-center justify-center rounded-xl text-white font-medium text-lg"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Save Estimate
        </Button>
      </div>

      {/* Pricebook Modal */}
      <PricebookSelector
        isOpen={isPricebookModalOpen}
        onClose={() => setIsPricebookModalOpen(false)}
        onItemSelect={handlePricebookSelection}
        showTaxableOnly={false}
      />
    </div>
  );
};

export default EstimateDetail;
