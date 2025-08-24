import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { Card, Button, Input, LoadingSpinner } from '..';
import { toast } from 'react-toastify';
import { api } from '../../utils/apiConfig';
import { formatCurrency } from '../../utils/formatters';
import { InvoiceItem, JobItem, TaxRate, InvoiceTemplate, Client } from '../../types/invoice';
import { Job } from '../../types/models';
import ItemsTable, { CommonItem } from '../ItemsTable';

interface FormState {
  invoiceNumber: string;
  subtotal: number;
  tax: number;
  total: number;
  balance: number;
  clientId: number;
  jobId?: number;
  issuedAt?: string;
  dueDate?: string;
  notes?: string;
  templateId?: number;  
  items: InvoiceItem[];
}

const InvoiceEditor: React.FC<{}> = () => {
  const { id } = useParams<{ id?: string }>();
  const history = useHistory();
  const isEditing = !!id;

  // State
  const [form, setForm] = useState<FormState>({
    invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
    subtotal: 0,
    tax: 0,
    total: 0,
    balance: 0,
    clientId: 0,
    issuedAt: new Date().toISOString().split('T')[0],
    items: []
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<Job[]>([]);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [templates, setTemplates] = useState<InvoiceTemplate[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Helper function to preserve payment amount when recalculating totals
  const calculateBalanceWithPayments = useCallback((newTotal: number) => {
    // If we're working with a job, preserve any existing payment amount
    if (form.jobId && form.total > 0 && form.balance < form.total) {
      // Calculate the amount that has been paid (total - balance)
      const paidAmount = form.total - form.balance;
      
      // Apply that same payment amount to the new total
      const newBalance = Math.max(0, newTotal - paidAmount);
      
      console.log('Preserving payment amount when calculating balance:', {
        jobId: form.jobId,
        oldTotal: form.total,
        oldBalance: form.balance,
        paidAmount,
        newTotal,
        newBalance
      });
      
      return Number(newBalance.toFixed(2));
    }
    
    // If not working with a job or no payments made, balance equals total
    return newTotal;
  }, [form.jobId, form.total, form.balance]);
  // Recalculate totals with proper tax handling (matching JobItemsTab calculation logic)
  const recalculateTotals = useCallback(() => {
    let subtotal = 0;
    let tax = 0;

    form.items.forEach(item => {
      // Calculate item subtotal (matching JobItemsTab calculation)
      const itemSubtotal = Number((item.quantity * item.price - (item.discount || 0)).toFixed(2));
      subtotal += itemSubtotal;
      
      // Calculate tax for taxable items (matching JobItemsTab logic)
      if (item.isTaxable && item.taxRateId) {
        // If item has a saved tax amount, use it (matching JobItemsTab behavior)
        if (typeof item.taxAmount === 'number' && !isNaN(item.taxAmount)) {
          tax += Number(item.taxAmount.toFixed(2));
        } else {
          // Otherwise calculate based on tax rate (matching JobItemsTab calculation)
          const taxRate = taxRates.find((tr) => tr.id === item.taxRateId);
          if (taxRate) {
            const itemTax = Number((itemSubtotal * (taxRate.rate / 100)).toFixed(2));
            tax += itemTax;
          }
        }
      }
    });

    // Format totals to 2 decimal places for consistency (matching JobItemsTab)
    subtotal = Number(subtotal.toFixed(2));
    tax = Number(tax.toFixed(2));
    const total = Number((subtotal + tax).toFixed(2));
    
    // Calculate balance preserving any payments (matching JobItemsTab balance calculation)
    const balance = calculateBalanceWithPayments(total);

    setForm(prev => ({
      ...prev,
      subtotal,
      tax,
      total,
      balance
    }));
  }, [form.items, taxRates, calculateBalanceWithPayments]);
  // Convert Invoice Items to Common Items format for the shared component
  const commonItems = useMemo(() => {
    return form.items.map(item => ({
      id: item.id,
      name: item.name,
      description: item.description || '',
      quantity: item.quantity,
      price: item.price,
      discount: item.discount || 0,
      subtotal: item.subtotal,
      total: item.total,
      taxRateId: item.taxRateId,
      isTaxable: item.isTaxable,
      taxAmount: item.taxAmount
    }));
  }, [form.items]);
  // Process job items to invoice items with proper tax handling
  const processJobItemsToInvoiceItems = useCallback((jobItems: JobItem[], job?: any): InvoiceItem[] => {
    return jobItems.map((item: JobItem): InvoiceItem => {
      // Calculate base subtotal with discount (matching JobItemsTab calculation)
      const itemSubtotal = Number((item.quantity * item.price - (item.discount || 0)).toFixed(2));
      
      // Use existing tax amount and rate if available
      let taxAmount = item.taxAmount;
      let taxRateId = item.taxRateId ?? undefined; // Convert null to undefined for type safety
      
      // If item is taxable but no tax amount is set, calculate it (matching JobItemsTab logic)
      if (taxAmount === undefined && item.isTaxable) {
        // Try to use item's specific tax rate first
        const itemTaxRate = taxRateId ? taxRates.find(tr => tr.id === taxRateId) : null;
        // Fall back to job's tax rate if item doesn't have one
        const jobTaxRate = job?.taxRateId ? taxRates.find(tr => tr.id === job.taxRateId) : null;
        // Use whichever tax rate we found
        const effectiveTaxRate = itemTaxRate || jobTaxRate;
        
        if (effectiveTaxRate) {
          taxAmount = Number((itemSubtotal * (effectiveTaxRate.rate / 100)).toFixed(2));
          taxRateId = effectiveTaxRate.id;
        } else {
          taxAmount = 0; // No applicable tax rate found
        }
      }

      // Ensure all numeric values are properly formatted (matching JobItemsTab precision)
      taxAmount = Number((taxAmount || 0).toFixed(2));
      const total = Number((itemSubtotal + taxAmount).toFixed(2));

      return {
        id: item.id,
        name: item.name || 'Unnamed Item',
        description: item.description || '',
        quantity: item.quantity,
        price: item.price,
        discount: item.discount || 0,
        subtotal: itemSubtotal,
        total,
        taxAmount,
        isTaxable: item.isTaxable,
        taxRateId: taxRateId,
        pricebookItemId: item.pricebookItemId
      };
    });
  }, [taxRates]);
  // Effect to recalculate totals when job is selected to ensure sync with JobItemsTab
  useEffect(() => {
    if (form.jobId && form.items.length > 0) {
      // Ensure totals match what would be calculated in JobItemsTab
      recalculateTotals();
    }
  }, [form.jobId, recalculateTotals]);

  // Effect to update totals when commonItems change
  useEffect(() => {
    recalculateTotals();
  }, [commonItems, recalculateTotals]);
    // Load data with job handling
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {        const urlParams = new URLSearchParams(window.location.search);
        const jobIdFromUrl = urlParams.get('jobId');
        const jobNumberFromUrl = urlParams.get('jobNumber');
        console.log('Loading invoice data:', { jobIdFromUrl, jobNumberFromUrl, isEditing, id });        // Fetch all necessary data
        const [clientsResponse, jobsResponse, taxRatesResponse, templatesResponse] = await Promise.all([
          api.get('/clients'),
          api.get('/jobs'),
          api.get('/tax-rates'),
          api.get('/invoice-templates')
        ]);

        console.log('🔍 DEBUG: API Responses:');
        console.log('  Jobs API response:', {
          status: jobsResponse.status,
          dataStructure: typeof jobsResponse.data,
          hasData: !!jobsResponse.data?.data,
          jobCount: Array.isArray(jobsResponse.data?.data) ? jobsResponse.data.data.length : 'N/A'
        });

        // Set base data
        const taxRatesData = Array.isArray(taxRatesResponse.data?.data) 
          ? taxRatesResponse.data.data 
          : Array.isArray(taxRatesResponse.data) 
            ? taxRatesResponse.data 
            : [];
        setTaxRates(taxRatesData);
        
        setClients(Array.isArray(clientsResponse.data?.data) ? clientsResponse.data.data : []);
        const jobsData = Array.isArray(jobsResponse.data?.data) ? jobsResponse.data.data : [];
        setJobs(jobsData);
        console.log('📊 Jobs loaded:', jobsData.length, 'total jobs for current company');
        setTemplates(Array.isArray(templatesResponse.data?.data) ? templatesResponse.data.data : []);        // Handle editing existing invoice
        if (isEditing && id) {
          const invoiceId = parseInt(id);
          if (isNaN(invoiceId)) {
            setError('Invalid invoice ID');
            return;
          }

          const invoiceResponse = await api.get(`/invoices/${invoiceId}`);
          const invoice = invoiceResponse.data?.data || invoiceResponse.data;
          if (!invoice) throw new Error('No invoice data found');

          // If invoice has a job, always sync with current job data for accurate totals
          if (invoice.jobId) {
            console.log('Invoice linked to job, syncing with current job data...');
            await syncWithJobData(invoice.jobId);
            
            // Set other invoice properties that don't change
            setForm(prev => ({
              ...prev,
              invoiceNumber: invoice.invoiceNumber,
              clientId: invoice.client.id,
              jobId: invoice.jobId,
              issuedAt: invoice.issuedAt ? new Date(invoice.issuedAt).toISOString().split('T')[0] : undefined,
              dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString().split('T')[0] : undefined,
              notes: invoice.notes,
              templateId: invoice.templateId
            }));
          } else {
            // For invoices not linked to jobs, use stored data as-is
            setForm(prev => ({
              ...prev,
              invoiceNumber: invoice.invoiceNumber,
              subtotal: invoice.subtotal,
              tax: invoice.tax,
              total: invoice.total,
              balance: invoice.balance,
              clientId: invoice.client.id,
              jobId: invoice.jobId,
              issuedAt: invoice.issuedAt ? new Date(invoice.issuedAt).toISOString().split('T')[0] : undefined,
              dueDate: invoice.dueDate ? new Date(invoice.dueDate).toISOString().split('T')[0] : undefined,
              notes: invoice.notes,
              templateId: invoice.templateId,
              items: invoice.items
            }));
          }

          if (invoice.client.id) {
            setFilteredJobs(jobsResponse.data?.data?.filter((job: Job) => job.clientId === invoice.client.id) || []);
          }        }
        // Handle creating invoice from job
        else if (jobIdFromUrl || jobNumberFromUrl) {
          let targetJobId: number | null = null;
          
          // If jobId is provided, use it directly
          if (jobIdFromUrl) {
            const jobId = parseInt(jobIdFromUrl);
            if (!isNaN(jobId)) {
              targetJobId = jobId;
            }
          }          // If jobNumber is provided, fetch the job directly by job number
          else if (jobNumberFromUrl) {
            const jobNumber = parseInt(jobNumberFromUrl);
            if (!isNaN(jobNumber)) {
              try {
                console.log(`🔍 Looking up job #${jobNumber} using direct API endpoint...`);
                
                // Force a new API call directly to the job number endpoint
                // This ensures we don't rely on client-side caching or the jobs list
                const jobResponse = await api.get(`/jobs/number/${jobNumber}`, {
                  headers: {
                    'Cache-Control': 'no-cache',
                    'Pragma': 'no-cache',
                    'If-None-Match': '' // Prevents 304 responses
                  }
                });
                
                // Extract job data safely handling both response formats
                const targetJob = jobResponse.data?.data || jobResponse.data;
                
                if (targetJob && targetJob.id) {
                  targetJobId = targetJob.id;
                  console.log(`✅ Found job ID ${targetJobId} for job number ${jobNumber}`);
                  console.log('  Job details:', {
                    id: targetJob.id,
                    jobNumber: targetJob.jobNumber,
                    title: targetJob.title,
                    clientId: targetJob.clientId
                  });
                } else {
                  throw new Error(`Job #${jobNumber} found in API response but data is invalid`);
                }
              } catch (jobLookupError: any) {
                console.error(`❌ Error looking up job #${jobNumber}:`, jobLookupError);
                const errorMessage = jobLookupError.response?.data?.message || jobLookupError.message || 'Unknown error';
                console.log('  API error details:', {
                  status: jobLookupError.response?.status,
                  statusText: jobLookupError.response?.statusText,
                  message: errorMessage
                });
                setError(`Job #${jobNumber} not found: ${errorMessage}`);
                toast.error(`Job #${jobNumber} not found`);
              }
            }
          }
          
          // Load the job data if we found a valid jobId
          if (targetJobId) {
            await handleJobSelect(targetJobId);
          }
        }
      } catch (err: any) {
        console.error('Error loading data:', err);
        setError(err.response?.data?.message || 'Error loading data');
        toast.error('Error loading data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [id, isEditing]);

  // Update filtered jobs when client changes
  useEffect(() => {
    if (form.clientId) {
      setFilteredJobs(jobs.filter((job: Job) => job.clientId === form.clientId));
    } else {
      setFilteredJobs([]);
    }
  }, [form.clientId, jobs]);
  // Handle form changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
      // Special handling for clientId to fetch full client details when selected
    if (name === 'clientId') {
      const clientId = value ? parseInt(value) : 0;
      setForm(prev => ({
        ...prev,
        [name]: clientId
      }));
        // If client is selected, fetch their details to ensure we have the address
      if (clientId && clientId > 0) {
        fetchClientDetails(clientId);
      }
    } else {
      setForm(prev => ({
        ...prev,
        [name]: name === 'jobId' || name === 'templateId' 
          ? (value ? parseInt(value) : undefined) 
          : value
      }));
    }
  };
    // Fetch client details to ensure we have complete address information
  const fetchClientDetails = async (clientId: number) => {
    if (!clientId) return;
    
    try {
      const response = await api.get(`/clients/${clientId}`);
      // Handle both possible API response structures
      const clientData = response.data?.data || response.data;
      
      if (clientData) {
        console.log('Fetched client details:', clientData);
        // Update the clients array with the fresh data to ensure address is available
        setClients(prev => {
          const updatedClients = [...prev];
          const index = updatedClients.findIndex(c => c.id === clientId);
          if (index !== -1) {
            // Merge the existing client data with the new data
            updatedClients[index] = {
              ...updatedClients[index],
              ...clientData,
              address: clientData.address || updatedClients[index].address,
              unit: clientData.unit || updatedClients[index].unit,
              city: clientData.city || updatedClients[index].city,
              state: clientData.state || updatedClients[index].state,
              zipCode: clientData.zipCode || updatedClients[index].zipCode,
              country: clientData.country || updatedClients[index].country,
              phone: clientData.phone || updatedClients[index].phone,
              email: clientData.email || updatedClients[index].email
            };
          } else {
            // Add the client if it doesn't exist in the array
            updatedClients.push(clientData);
          }
          return updatedClients;
        });
      }
    } catch (err) {
      console.error('Error fetching client details:', err);
      toast.error('Error fetching client details');
    }
  };

  // Update client and job selection - make sure we get client address details
  useEffect(() => {
    if (form.clientId > 0) {
      fetchClientDetails(form.clientId);
    }
  }, [form.clientId]);

  // Handle adding new item
  const handleAddItem = () => {
    const newItem: InvoiceItem = {
      name: '',
      description: '',
      quantity: 1,
      price: 0,
      subtotal: 0,
      total: 0
    };
    
    setForm(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }));
  };

  // Handle removing item
  const handleRemoveItem = (index: number) => {
    setForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };  // Handle item changes with tax calculations
  const handleItemChange = (index: number, field: string, value: any) => {
    const updatedItems = [...form.items];
    let item = { ...updatedItems[index] };

    try {
      if (field === 'quantity' || field === 'price' || field === 'discount') {
        // Parse numeric values safely
        const quantity = field === 'quantity' ? parseFloat(value) || 0 : item.quantity;
        const price = field === 'price' ? parseFloat(value) || 0 : item.price;
        const discount = field === 'discount' ? parseFloat(value) || 0 : (item.discount || 0);
        
        // Calculate subtotal after discount
        const subtotal = Number((quantity * price - discount).toFixed(2));

        // Calculate tax if item has a tax rate
        let taxAmount = 0;
        if (item.isTaxable && item.taxRateId) {
          const taxRate = taxRates.find((tr) => tr.id === item.taxRateId);
          if (taxRate) {
            taxAmount = Number((subtotal * (taxRate.rate / 100)).toFixed(2));
          }
        }
        
        // Update item values
        item = {
          ...item,
          quantity,
          price,
          discount,
          subtotal,
          taxAmount,
          total: Number((subtotal + taxAmount).toFixed(2))
        };
      } else if (field === 'taxRateId') {
        // Handle tax rate changes
        const taxRateId = parseInt(value);
        const subtotal = Number((item.quantity * item.price - (item.discount || 0)).toFixed(2));
        
        let taxAmount = 0;
        if (taxRateId && item.isTaxable) {
          const taxRate = taxRates.find((tr) => tr.id === taxRateId);
          if (taxRate) {
            taxAmount = Number((subtotal * (taxRate.rate / 100)).toFixed(2));
          }
        }
        
        item = {
          ...item,
          taxRateId,
          taxAmount,
          total: Number((subtotal + taxAmount).toFixed(2))
        };
      } else if (field === 'isTaxable') {
        // Handle taxable status changes
        const isTaxable = value;
        const subtotal = Number((item.quantity * item.price - (item.discount || 0)).toFixed(2));
        
        let taxAmount = 0;
        if (isTaxable && item.taxRateId) {
          const taxRate = taxRates.find((tr) => tr.id === item.taxRateId);
          if (taxRate) {
            taxAmount = Number((subtotal * (taxRate.rate / 100)).toFixed(2));
          }
        }
        
        item = {
          ...item,
          isTaxable,
          taxAmount,
          total: Number((subtotal + taxAmount).toFixed(2))
        };
      } else {
        // Handle other field changes
        item = {
          ...item,
          [field]: value
        };
      }

      updatedItems[index] = item;
      setForm(prev => ({ ...prev, items: updatedItems }));
      
      // Recalculate totals immediately
      recalculateTotals();
      
      // Update corresponding job item if this invoice is linked to a job
      if (form.jobId && item.id) {
        api.get(`/jobs/${form.jobId}/items`)
          .then(response => {
            const jobItems = response.data?.data || [];
            const jobItem = jobItems.find((ji: JobItem) => ji.id === item.id);
            
            if (jobItem) {
              api.put(`/jobs/items/${jobItem.id}`, {
                name: item.name,
                description: item.description,
                quantity: item.quantity,
                price: item.price,
                discount: item.discount,
                isTaxable: item.isTaxable,
                taxRateId: item.taxRateId,
                taxAmount: item.taxAmount,
                pricebookItemId: item.pricebookItemId
              }).catch(err => {
                console.error('Error updating job item:', err);
              });
            }
          })
          .catch(err => {
            console.error('Error fetching job items:', err);
          });
      }
    } catch (err) {
      console.error('Error updating item:', err);
      toast.error('Error updating item');
    }
  };  // Fetch job address details
  const fetchJobAddress = async (jobId: number) => {
    try {
      const jobResponse = await api.get(`/jobs/${jobId}`);
      let jobData = jobResponse.data?.data || jobResponse.data;
      
      if (!jobData) {
        throw new Error('No job data found');
      }

      console.log('Fetched job details:', jobData);

      // Only use job-specific address fields - no client fallback
      return {
        jobAddress: jobData.jobAddress || '',
        jobUnit: jobData.jobUnit || '',
        jobCity: jobData.jobCity || '',
        jobState: jobData.jobState || '',
        jobZipCode: jobData.jobZipCode || '',
        jobCountry: jobData.jobCountry || '',
        clientId: jobData.clientId
      };
    } catch (error) {
      console.error('Error fetching job address:', error);
      return {
        jobAddress: '',
        jobUnit: '',
        jobCity: '',
        jobState: '',
        jobZipCode: '',
        jobCountry: '',
        clientId: null
      };
    }
  };

  // Sync invoice data with current job state to ensure consistency with JobItemsTab
  const syncWithJobData = useCallback(async (jobId: number) => {
    try {
      // Fetch fresh job data to ensure sync with JobItemsTab
      const [jobResponse, jobItemsResponse, paymentsResponse] = await Promise.all([
        api.get(`/jobs/${jobId}`),
        api.get(`/jobs/${jobId}/items`),
        api.get(`/payments/job/${jobId}`)
      ]);

      const jobData = jobResponse.data?.data || jobResponse.data;
      const jobItems = jobItemsResponse.data?.data || [];
      const paymentsData = paymentsResponse.data?.data || [];

      // Process items using the same logic as JobItemsTab
      const invoiceItems: InvoiceItem[] = processJobItemsToInvoiceItems(jobItems, jobData);

      // Calculate totals using the same logic as JobItemsTab
      const subtotal = invoiceItems.reduce((sum, item) => sum + item.subtotal, 0);
      const tax = invoiceItems.reduce((sum, item) => sum + (item.taxAmount || 0), 0);
      const total = subtotal + tax;

      // Calculate balance (same as JobItemsTab logic)
      const paidAmount = paymentsData.reduce((sum: number, payment: any) => {
        if (payment.status === 'Completed') {
          return sum + (Number(payment.amount) || 0) + (Number(payment.tip) || 0);
        }
        return sum;
      }, 0);
      const balance = total - paidAmount;

      // Update form with synced data
      setForm(prev => ({
        ...prev,
        subtotal: Number(subtotal.toFixed(2)),
        tax: Number(tax.toFixed(2)),
        total: Number(total.toFixed(2)),
        balance: Number(balance.toFixed(2)),
        items: invoiceItems
      }));

    } catch (error) {
      console.error('Error syncing with job data:', error);
    }
    }, [processJobItemsToInvoiceItems]);

  // Handle job selection
  const handleJobSelect = async (jobId: number) => {
    try {
      // Fetch job address details
      const jobData = await fetchJobAddress(jobId);
      
      if (jobData) {
        // Ensure tax rates are loaded
        if (!Array.isArray(taxRates) || taxRates.length === 0) {
          const taxRatesResponse = await api.get('/tax-rates');
          const taxRatesData = taxRatesResponse.data?.data || [];
          setTaxRates(taxRatesData);
        }

        // Always fetch fresh job items
        const jobItemsResponse = await api.get(`/jobs/${jobId}/items`);
        const jobItems = jobItemsResponse.data?.data || [];

        console.log('Processing job items for invoice:', jobItems.length, 'items found');

        // Process items
        const invoiceItems: InvoiceItem[] = processJobItemsToInvoiceItems(jobItems, jobData);

        // Calculate totals
        const subtotal = invoiceItems.reduce((sum, item) => sum + item.subtotal, 0);
        const tax = invoiceItems.reduce((sum, item) => sum + (item.taxAmount || 0), 0);
        const total = subtotal + tax;

        // Fetch payments to calculate balance
        const paymentsResponse = await api.get(`/payments/job/${jobId}`);
        const paymentsData = paymentsResponse.data?.data || [];
        const paidAmount = paymentsData.reduce((sum: number, payment: any) => {
          if (payment.status === 'Completed') {
            return sum + (Number(payment.amount) || 0) + (Number(payment.tip) || 0);
          }
          return sum;
        }, 0);
        const balance = total - paidAmount;

        // Update form with new data
        setForm(prev => ({
          ...prev,
          clientId: jobData.clientId,
          jobId,
          subtotal: Number(subtotal.toFixed(2)),
          tax: Number(tax.toFixed(2)),
          total: Number(total.toFixed(2)),
          balance: Number(balance.toFixed(2)),
          items: invoiceItems,
          // Keep existing template and due date if set, otherwise use defaults
          templateId: prev.templateId,
          dueDate: prev.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }));

        // Update filtered jobs for this client
        setFilteredJobs(jobs.filter((job: Job) => job.clientId === jobData.clientId));
      }
    } catch (err) {
      console.error('Error processing job selection:', err);
      toast.error('Error loading job data');
    }
  };// Save the invoice
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const invoiceData = {
        invoiceNumber: form.invoiceNumber,
        subtotal: form.subtotal,
        tax: form.tax,
        total: form.total,
        balance: form.balance,
        clientId: form.clientId,
        jobId: form.jobId,
        issuedAt: form.issuedAt,        dueDate: form.dueDate,
        notes: form.notes,
        templateId: form.templateId,
        // Always use client address for billing
        items: form.items.map(item => ({
          name: item.name,
          description: item.description,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.subtotal,
          total: item.total,
          taxRateId: item.taxRateId,
          pricebookItemId: item.pricebookItemId
        }))
      };
        if (isEditing && id) {
        // Ensure the ID is a valid number
        const invoiceId = parseInt(id);
        if (isNaN(invoiceId)) {
          throw new Error('Invalid invoice ID');
        }
        await api.put(`/invoices/${invoiceId}`, invoiceData);
        toast.success(`Invoice #${form.invoiceNumber} updated successfully`);
        history.push(`/invoices/${invoiceId}`);
      } else {
        const response = await api.post('/invoices', invoiceData);
        const newInvoiceId = response.data.id || response.data.data?.id;
        toast.success(`Invoice #${form.invoiceNumber} created successfully`);
        history.push(`/invoices/${newInvoiceId}`);
      }
    } catch (err: any) {
      console.error('Error saving invoice:', err);
      toast.error(err.response?.data?.message || 'Error saving invoice');
    } finally {
      setSaving(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  // Additional safety check to ensure all arrays are initialized
  if (!Array.isArray(clients) || !Array.isArray(jobs) || !Array.isArray(taxRates) || !Array.isArray(templates)) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-white">
      <div className="w-full max-w-none px-8 py-6">
        {/* Header section */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">
            {isEditing ? `Edit Invoice #${form.invoiceNumber}` : 'Create New Invoice'}
          </h1>
          <div className="flex space-x-2">
            <Button
              variant="secondary"
              onClick={() => history.goBack()}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={saving || !form.clientId || form.items.length === 0}
              loading={saving}
              className="bg-yellow-400 hover:bg-yellow-500 text-black"
            >
              {isEditing ? 'Update Invoice' : 'Create Invoice'}
            </Button>
          </div>
        </div>
      
        {/* Client and Service Address section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-6">          {/* Bill to section */}
          <div className="col-span-1">
            <h2 className="text-sm font-semibold mb-2">Bill to:</h2>
            <div className="bg-gray-50 p-4 rounded-md border border-gray-200">              {form.clientId > 0 ? (
                <div className="text-gray-700">
                  <div className="font-semibold">{clients.find(c => c.id === form.clientId)?.name}</div>
                  {(() => {
                    const client = clients.find(c => c.id === form.clientId);
                    const hasAddress = client?.address || client?.city || client?.state || client?.zipCode;
                    
                    return (
                      <>
                        {client?.address && <div>{client.address}</div>}
                        {client?.unit && <div>{client.unit}</div>}
                        {(client?.city || client?.state || client?.zipCode) && (
                          <div>
                            {[client?.city, client?.state, client?.zipCode].filter(Boolean).join(', ')}
                          </div>
                        )}
                        {client?.country && <div>{client.country}</div>}
                        {client?.phone && <div>Phone: {client.phone}</div>}
                        {client?.email && <div>Email: {client.email}</div>}
                        {!hasAddress && <div className="text-gray-500 italic">No address available</div>}
                      </>
                    );
                  })()}
                </div>
              ) : (
                <div className="text-center py-3 text-gray-500 italic">
                  Please select a client in the "Service address" section.
                </div>
              )}
            </div>
          </div>          {/* Service address section */}
          <div className="col-span-1">
            <h2 className="text-sm font-semibold mb-2">Service address:</h2>
            <div className="bg-gray-50 p-4 rounded-md border border-gray-200">
              {(() => {
                if (!form.jobId) {
                  return (
                    <div className="text-gray-500 italic text-sm">
                      No service address available
                    </div>
                  );
                }

                const selectedJob = jobs.find(job => job.id === form.jobId);
                if (!selectedJob) {
                  return (
                    <div className="text-gray-500 italic text-sm">
                      Job not found
                    </div>
                  );
                }

                // Try job address first, fallback to client address
                const address = selectedJob.jobAddress || selectedJob.client?.address;
                const unit = selectedJob.jobUnit || selectedJob.client?.unit;
                const city = selectedJob.jobCity || selectedJob.client?.city;
                const state = selectedJob.jobState || selectedJob.client?.state;
                const zipCode = selectedJob.jobZipCode || selectedJob.client?.zipCode;
                const country = selectedJob.jobCountry || selectedJob.client?.country;

                const hasAddress = address || city || state || zipCode;
                
                return hasAddress ? (
                  <div className="text-sm">
                    <div className="font-semibold text-gray-900 mb-1">Job #{selectedJob.id}</div>
                    {address && <div>{address}</div>}
                    {unit && <div>Unit {unit}</div>}
                    {(city || state || zipCode) && (
                      <div>{[city, state, zipCode].filter(Boolean).join(', ')}</div>
                    )}                    {country && <div>{country}</div>}
                    {/* Additional job details like contact info */}
                    {selectedJob?.jobContactPhone && <div>Phone: {selectedJob.jobContactPhone}</div>}
                    {selectedJob?.jobContactEmail && <div>Email: {selectedJob.jobContactEmail}</div>}
                  </div>
                ) : (
                  <div className="text-gray-500 italic text-sm">
                    No service address available for this job
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Invoice details section */}
          <div className="col-span-1">
            <div className="grid grid-cols-2 gap-4 h-full">
              <div>
                <h2 className="text-sm font-semibold mb-2">Invoice #:</h2>
                <Input
                  name="invoiceNumber"
                  value={form.invoiceNumber}
                  onChange={handleChange}
                  placeholder="Invoice Number"
                  className="mb-2"
                />
                
                <h2 className="text-sm font-semibold mb-2">Invoice date:</h2>
                <Input
                  type="date"
                  name="issuedAt"
                  value={form.issuedAt || new Date().toISOString().split('T')[0]}
                  onChange={handleChange}
                  className="mb-2"
                />
              </div>
              
              <div>
                <h2 className="text-sm font-semibold mb-2">Due date:</h2>
                <Input
                  type="date"
                  name="dueDate"
                  value={form.dueDate || ''}
                  onChange={handleChange}
                  className="mb-2"
                />
                
                <h2 className="text-sm font-semibold mb-2">Template:</h2>
                <select
                  name="templateId"
                  value={form.templateId || ''}
                  onChange={handleChange}
                  className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >                  <option key="default-template" value="">Default template</option>
                  {Array.isArray(templates) && templates.map(template => (
                    <option key={`template-${template.id}`} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
          {/* Invoice Items section */}
        <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Invoice Items</h2>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleAddItem}
              className="bg-yellow-100 hover:bg-yellow-200 text-yellow-800 border border-yellow-300"
            >
              + Add Item
            </Button>
          </div>
          
          <ItemsTable
            items={commonItems}
            taxRates={taxRates}
            isLoading={loading}
            showTaxableColumn={true}
            onAddItem={handleAddItem}
            onRemoveItem={handleRemoveItem}
            onItemChange={handleItemChange}
            emptyStateTitle="No Invoice Items"
            emptyStateMessage="Add items to this invoice."
            addItemButtonText="Add Invoice Item"
          />
          
          <div className="mt-4 flex justify-end">
            <div className="w-1/3">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-700">Subtotal:</span>
                  <span className="text-sm text-gray-900">{formatCurrency(form.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-700">Tax:</span>
                  <span className="text-sm text-gray-900">{formatCurrency(form.tax)}</span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2 mt-2">
                  <span className="text-sm font-bold text-gray-900">Total:</span>
                  <span className="text-sm font-bold text-gray-900">{formatCurrency(form.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Payment summary */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            {/* Empty space or additional content */}
          </div>
          <div>
            <h2 className="text-sm font-bold mb-2">Payment Summary</h2>
            <div className="bg-gray-50 p-4 rounded-md border border-gray-200">
              <div className="flex justify-between mb-2">
                <span className="text-sm text-gray-600">Subtotal:</span>
                <span className="text-sm font-medium">{formatCurrency(form.subtotal)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-gray-600">Tax:</span>
                <span className="text-sm font-medium">{formatCurrency(form.tax)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-gray-600">Discount:</span>
                <span className="text-sm font-medium">$0.00</span>
              </div>
              <div className="flex justify-between border-t border-gray-300 pt-2 mt-2 text-yellow-800">
                <span className="text-sm font-bold">Total:</span>
                <span className="text-sm font-bold">{formatCurrency(form.total)}</span>
              </div>
              <div className="flex justify-between mt-2 bg-yellow-50 p-2 rounded">
                <span className="text-sm font-medium text-yellow-800">Balance Due:</span>
                <span className="text-sm font-medium text-yellow-800">{formatCurrency(form.balance)}</span>
              </div>
              <div className="flex justify-between border-t border-gray-300 pt-2 mt-2">
                <span className="text-sm font-medium">Due Date:</span>
                <span className="text-sm font-medium">{form.dueDate || 'Not set'}</span>              </div>
            </div>
          </div>
        </div>
        
        {/* Notes section */}
        <div className="mt-6">
          <h2 className="text-sm font-bold mb-2">Notes (Optional)</h2>
          <textarea
            name="notes"
            value={form.notes || ''}
            onChange={handleChange}
            rows={3}
            className="block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
            placeholder="Invoice notes, special instructions, terms, etc."
          />
        </div>
      </div>
    </div>
  );
};

export default InvoiceEditor;

// Fetch job items if needed
export const fetchJobItemsIfNeeded = async (jobData: any) => {  try {
    console.log('Checking job items:', {
      hasItems: !!jobData.items,
      itemsLength: jobData.items?.length
    });

    if (!jobData.items || jobData.items.length === 0) {
      console.log('Fetching items for job:', jobData.id);
      const itemsResponse = await api.get(`/jobs/${jobData.id}/items`);
      
      // Handle both possible API response structures
      const items = itemsResponse.data?.data || itemsResponse.data;
      
      if (!items) {
        console.warn('No items found for job:', jobData.id);
        jobData.items = [];
      } else {
        console.log('Fetched job items:', items);
        jobData.items = items;
      }
    }
    
    return jobData;
  } catch (error) {
    console.error('Error fetching job items:', error);
    // Return original job data with empty items instead of throwing
    return {
      ...jobData,
      items: []
    };
  }
};
