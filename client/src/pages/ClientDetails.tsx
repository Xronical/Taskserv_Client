import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Table } from '../components/Table';
import { Input } from '../components/Input';
import AddressAutocomplete from '../components/AddressAutocomplete';
import { GOOGLE_PLACES_API_KEY as PLACES_API_KEY, AddressDetails } from '../utils/googlePlacesConfig';
import { 
  ChevronDownIcon, 
  PhoneIcon, 
  ChatIcon, 
  PlusIcon, 
  DotsVerticalIcon, 
  PencilAltIcon,
  MailIcon,
  LocationMarkerIcon,
  CurrencyDollarIcon,
  ClipboardListIcon,
  DocumentTextIcon,
  OfficeBuildingIcon,
  TagIcon,
  UserGroupIcon,
  StarIcon,
  CreditCardIcon,
  XIcon
} from '@heroicons/react/outline';
import { api, clientAPI } from '../utils/apiConfig';
import { Dialog } from '@headlessui/react';
import { ExclamationIcon } from '@heroicons/react/outline';
import { toastService } from '../utils/toast';
import ClientForm from '../components/ClientForm';

const jobColumns = [
  { 
    header: 'Job #', 
    accessor: (job: any) => (
      <a href={"/jobs/" + job.jobNumber} className="text-blue-600 hover:underline font-medium">
        #{job.jobNumber}
      </a>
    )
  },
  { 
    header: 'Job Title', 
    accessor: (job: any) => (
      <div className="font-medium text-gray-900">
        {job.title || `Job #${job.jobNumber}`}
      </div>
    )
  },  { 
    header: 'Job Contact Name', 
    accessor: (job: any) => {
      if (job.jobContactName) {
        return (
          <span className="font-medium text-gray-900">{job.jobContactName}</span>
        );
      }
      return (
        <span className="text-gray-600">{job.client?.name || '-'}</span>
      );
    }
  },
  { 
    header: 'Schedule', 
    accessor: (job: any) => (
      <div className="text-sm">
        <div className="font-medium">Start: {job.scheduledAt ? new Date(job.scheduledAt).toLocaleString() : '-'}</div>
        {job.endTime && <div className="text-gray-600">End: {new Date(job.endTime).toLocaleString()}</div>}
      </div>
    )
  },   { 
    header: 'Job Contact Phone', 
    accessor: (job: any) => {
      if (job.jobContactPhone) {
        return (
          <span className="font-medium text-gray-900">{job.jobContactPhone}</span>
        );
      }
      return (
        <span className="text-gray-600">{job.client?.phone || '-'}</span>
      );
    }
  },  { 
    header: 'Job Contact Email', 
    accessor: (job: any) => {
      if (job.jobContactEmail) {
        return (
          <span className="font-medium text-gray-900">{job.jobContactEmail}</span>
        );
      }
      return (
        <span className="text-gray-600">{job.client?.email || '-'}</span>
      );
    }
  },  { 
    header: 'Service Address', 
    accessor: (job: any) => {
      if (job.jobAddress) {
        return (
          <div className="font-medium text-gray-900">{job.jobAddress}</div>
        );
      }
      return (
        <span className="text-gray-600">{job.client?.address || '-'}</span>
      );
    }
  },
  { 
    header: 'Status', 
    accessor: (job: any) => (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
        job.status === 'Completed' ? 'bg-green-100 text-green-800' :
        job.status === 'InProgress' ? 'bg-blue-100 text-blue-800' :
        job.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
        job.status === 'Cancelled' ? 'bg-red-100 text-red-800' :
        'bg-gray-100 text-gray-800'
      }`}>
        {job.status}
      </span>
    )
  },
  { 
    header: 'Job Type', 
    accessor: (job: any) => (
      <div>
        {job.jobType ? (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-100">
            {job.jobType.name}
          </span>
        ) : (
          <span className="text-gray-400 text-xs">Not specified</span>
        )}
      </div>
    )
  }
];

const invoiceColumns = [
  { header: 'Id', accessor: (inv: any) => <a href={`/invoices/${inv.id}`} className="text-blue-600 hover:underline">{inv.invoiceNumber || inv.id}</a> },
  { header: 'Created', accessor: (inv: any) => inv.createdAt ? new Date(inv.createdAt).toLocaleString() : '-' },
  { header: 'Sent', accessor: (inv: any) => inv.sentAt ? new Date(inv.sentAt).toLocaleString() : '-' },
  { header: 'Total', accessor: (inv: any) => inv.total != null ? inv.total.toFixed(2) : '-' },
  { header: 'Amount Due', accessor: (inv: any) => inv.balance != null ? inv.balance.toFixed(2) : '-' },
  { header: 'Past Due', accessor: (inv: any) => inv.pastDue != null ? inv.pastDue.toFixed(2) : '0.00' },
  { header: 'Due By', accessor: (inv: any) => inv.dueDate ? new Date(inv.dueDate).toLocaleString() : '-' },
];

const addressColumns = [
  { 
    header: 'Name', 
    accessor: (addr: any) => addr.name 
  },
  { 
    header: 'Address', 
    accessor: (addr: any) => addr.address 
  },
  { 
    header: 'City', 
    accessor: (addr: any) => addr.city 
  },
  { 
    header: 'State', 
    accessor: (addr: any) => addr.state 
  },
  { 
    header: 'Zipcode', 
    accessor: (addr: any) => addr.zipCode 
  },
  { 
    header: 'Jobs', 
    accessor: (addr: any) => addr.jobCount 
  },
  { 
    header: 'Total', 
    accessor: (addr: any) => `$${addr.total?.toFixed(2) || '0.00'}` 
  },
  { 
    header: 'Due', 
    accessor: (addr: any) => `$${addr.due?.toFixed(2) || '0.00'}` 
  },
  { 
    header: 'Past Due', 
    accessor: (addr: any) => `$${addr.pastDue?.toFixed(2) || '0.00'}` 
  }
];

const estimateColumns = [
  { header: 'Estimate ID', accessor: (estimate: any) => <a href={`/estimates/${estimate.id}`} className="text-blue-600 hover:underline">EST-{estimate.id}</a> },
  { header: 'Title', accessor: (estimate: any) => estimate.title || '-' },
  { header: 'Status', accessor: (estimate: any) => (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
      estimate.status === 'Unsent' ? 'bg-gray-100 text-gray-800' :
      estimate.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
      estimate.status === 'Approved' ? 'bg-green-100 text-green-800' :
      estimate.status === 'Declined' ? 'bg-red-100 text-red-800' :
      estimate.status === 'Won' ? 'bg-blue-100 text-blue-800' :
      estimate.status === 'Archived' ? 'bg-gray-100 text-gray-600' :
      'bg-gray-100 text-gray-800'
    }`}>
      {estimate.status}
    </span>
  ) },
  { header: 'Total', accessor: (estimate: any) => `$${estimate.total?.toFixed(2) || '0.00'}` },
  { header: 'Created', accessor: (estimate: any) => estimate.createdAt ? new Date(estimate.createdAt).toLocaleDateString() : '-' },  { header: 'Valid Until', accessor: (estimate: any) => estimate.validUntil ? new Date(estimate.validUntil).toLocaleDateString() : '-' },
];

const paymentColumns = [
  { header: 'Payment ID', accessor: (payment: any) => <a href={`/payments/${payment.id}`} className="text-blue-600 hover:underline">PAY-{payment.id}</a> },
  { header: 'Invoice', accessor: (payment: any) => payment.invoice ? <a href={`/invoices/${payment.invoice.id}`} className="text-blue-600 hover:underline">{payment.invoice.invoiceNumber || payment.invoice.id}</a> : '-' },  { header: 'Job', accessor: (payment: any) => payment.job ? <a href={`/jobs/${payment.job.jobNumber}`} className="text-blue-600 hover:underline">{payment.job.jobNumber}</a> : '-' },
  { header: 'Amount', accessor: (payment: any) => `$${payment.amount?.toFixed(2) || '0.00'}` },
  { header: 'Method', accessor: (payment: any) => (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
      payment.paymentMethod === 'cash' ? 'bg-green-100 text-green-800' :
      payment.paymentMethod === 'check' ? 'bg-blue-100 text-blue-800' :
      payment.paymentMethod === 'credit_card' ? 'bg-purple-100 text-purple-800' :
      payment.paymentMethod === 'bank_transfer' ? 'bg-indigo-100 text-indigo-800' :
      'bg-gray-100 text-gray-800'
    }`}>
      {payment.paymentMethod?.replace('_', ' ') || 'Unknown'}
    </span>
  ) },
  { header: 'Status', accessor: (payment: any) => (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
      payment.status === 'completed' ? 'bg-green-100 text-green-800' :
      payment.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
      payment.status === 'failed' ? 'bg-red-100 text-red-800' :
      payment.status === 'refunded' ? 'bg-gray-100 text-gray-800' :
      'bg-gray-100 text-gray-800'
    }`}>
      {payment.status}
    </span>
  ) },
  { header: 'Date', accessor: (payment: any) => payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString() : '-' },
  { header: 'Reference', accessor: (payment: any) => payment.reference || '-' },
];

const CollapsibleSection: React.FC<{ title: string; children: React.ReactNode; icon?: React.ReactNode }> = ({ title, children, icon }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-4">
      <button
        className="w-full flex justify-between items-center py-2 px-3 text-left font-medium text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 rounded-lg transition-all duration-200 hover:shadow-sm text-sm"
        onClick={() => setOpen((v) => !v)}
      >
        <div className="flex items-center space-x-2">
          {icon && <span className="text-gray-500">{icon}</span>}
          <span>{title}</span>
        </div>
        <ChevronDownIcon className={`w-4 h-4 transform transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="pl-3 pt-2 pb-2 animate-in slide-in-from-top-1 duration-200">
          {children}
        </div>
      )}
    </div>
  );
};

const ClientDetails: React.FC = () => {
  const { clientNumber } = useParams<{ clientNumber: string }>();
  const [client, setClient] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);  const [activeTab, setActiveTab] = useState(() => {
    // Try to restore tab from localStorage
    return localStorage.getItem('clientDetailsActiveTab') || 'Jobs';
  });
  
  const [tabList, setTabList] = useState([
    { label: 'Jobs', count: 0 },
    { label: 'Estimates', count: 0 },
    { label: 'Invoices', count: 0 },
    { label: 'Payments', count: 0 },
    { label: 'Addresses', count: 1 },
    { label: 'Calls' },
    { label: 'More', icon: <ChevronDownIcon className="w-4 h-4 inline" /> },
  ]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showActionsDropdown, setShowActionsDropdown] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showEditAddressModal, setShowEditAddressModal] = useState(false);
  const [showClientActions, setShowClientActions] = useState(false);
  
  const [addressForm, setAddressForm] = useState({
    fullAddress: '',
    address: client?.address || '',
    unit: client?.unit || '',
    city: client?.city || '',
    state: client?.state || '',
    zipCode: client?.zipCode || '',
    country: client?.country || 'Canada',
  });
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    firstName: client?.name || '',
    lastName: '',
    companyName: client?.company?.name || '',
    phone: client?.phone || '',
    phoneExt: '',
    secondaryPhone: '',
    secondaryPhoneExt: '',
    email: client?.email || '',
    adSource: '',
    allowBilling: false,
    address: client?.address || '',
    unit: client?.unit || '',
    city: client?.city || '',
    region: '',
    postalCode: client?.zipCode || '',
    country: client?.country || 'Canada',
    mapLocation: '',
  });
  const dropdownRef = useRef<HTMLDivElement>(null);
  // Edit handler: navigate to edit page
  const onEditClient = (clientData: any) => {
    setFormData({
      firstName: clientData.name || '',
      lastName: '',
      companyName: clientData.company?.name || '',
      phone: clientData.phone || '',
      phoneExt: '',
      secondaryPhone: '',
      secondaryPhoneExt: '',
      email: clientData.email || '',
      adSource: '',
      allowBilling: false,
      address: clientData.address || '',
      unit: clientData.unit || '',
      city: clientData.city || '',
      region: '',
      postalCode: clientData.zipCode || '',
      country: clientData.country || 'Canada',
      mapLocation: '',
    });
    setIsEditModalOpen(true);
  };  // Delete handler: open modal
  const onDeleteClient = () => {
    setShowDeleteModal(true);
  };
  
  // Confirm delete
  const confirmDeleteClient = async () => {
    setDeleting(true);
    setError(null);
    try {      console.log(`Deleting client with ID: ${client.id}`);
      const response = await clientAPI.delete(client.id);
      console.log('Delete response:', response.data);
      
      toastService.success('Client deleted successfully');
      // Delay the redirect slightly to allow the toast to be seen
      setTimeout(() => {
        window.location.href = '/clients';
      }, 1000);
    } catch (err: any) {
      console.error('Error deleting client:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to delete client';
      setError(errorMsg);
      toastService.error(errorMsg);
    } finally {
      setDeleting(false);
    }
  };

  // Close dropdown on outside click
  useEffect(() => {
    if (!showDropdown) return;
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDropdown]);
  
  useEffect(() => {
    setLoading(true);
    clientAPI.getByClientNumber(clientNumber)
      .then(res => {
        console.log('Client data received:', res.data.data);
        const clientData = res.data.data;
          // Process jobs to ensure client reference and proper fallback
        if (clientData.jobs && clientData.jobs.length > 0) {
          clientData.jobs = clientData.jobs.map((job: any) => ({
            ...job,
            client: {
              id: clientData.id,
              name: clientData.name,
              phone: clientData.phone,
              email: clientData.email,
              address: clientData.address,
              city: clientData.city,
              state: clientData.state,
              zipCode: clientData.zipCode,
              country: clientData.country
            }
          }));
        }
        
        // Process estimates to ensure client reference and proper fallback
        if (clientData.estimates && clientData.estimates.length > 0) {
          clientData.estimates = clientData.estimates.map((estimate: any) => ({
            ...estimate,
            client: {
              id: clientData.id,
              name: clientData.name,
              phone: clientData.phone,
              email: clientData.email,
              address: clientData.address,
              city: clientData.city,
              state: clientData.state,
              zipCode: clientData.zipCode,
              country: clientData.country
            }
          }));
        }        console.log('Job data sample:', clientData.jobs?.[0]);
        
        // Fetch client payments separately with error handling
        return api.get(`/payments/client/${clientData.id}`)
          .then(paymentsResponse => {
            clientData.payments = paymentsResponse.data?.data || [];
            console.log('Client payments:', clientData.payments);
            return clientData;
          })
          .catch(paymentsErr => {
            console.warn('Failed to fetch client payments:', paymentsErr);
            clientData.payments = []; // Set empty array if payments fetch fails
            return clientData;
          });
      })
      .then((clientData) => {
        setClient(clientData);
        
        // Update tab counts based on actual data
        setTabList(prev => prev.map(tab => {
          switch (tab.label) {
            case 'Jobs':
              return { ...tab, count: clientData.jobs?.length || 0 };
            case 'Estimates':
              return { ...tab, count: clientData.estimates?.length || 0 };
            case 'Invoices':
              return { ...tab, count: clientData.invoices?.length || 0 };
            case 'Payments':
              return { ...tab, count: clientData.payments?.length || 0 };
            default:
              return tab;
          }
        }));      })
      .catch(err => setError('Failed to load client'))
      .finally(() => setLoading(false));
  }, [clientNumber]);
  useEffect(() => {
    const fullAddress = [
      client?.address,
      client?.city,
      `${client?.state || ''}${client?.zipCode ? ' ' + client?.zipCode : ''}`,
      client?.country
    ].filter(Boolean).join(', ');
    
    setAddressForm({
      fullAddress: fullAddress,
      address: client?.address || '',
      unit: client?.unit || '',
      city: client?.city || '',
      state: client?.state || '',
      zipCode: client?.zipCode || '',
      country: client?.country || 'Canada',
    });
  }, [client]);
  // When tab changes, persist to localStorage
  useEffect(() => {
    localStorage.setItem('clientDetailsActiveTab', activeTab);
  }, [activeTab]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading...</div>;
  if (error) return <div className="p-8 text-center text-red-500">{error}</div>;
  if (!client) return <div className="p-8 text-center text-gray-500">Client not found.</div>;
  
  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Optimally Sized Sidebar */}
      <aside className="w-full lg:w-80 bg-white border-r border-gray-200 shadow-sm">
        <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <h2 className="text-xl font-bold text-gray-900">Client #{client.clientNumber}: {client.name}</h2>
                <div className="flex items-center space-x-1">
                  <StarIcon className="w-4 h-4 text-yellow-400 fill-current" />
                  <span className="text-xs text-gray-600">Premium</span>
                </div>
              </div>
              <div className="space-y-1 text-sm text-gray-600 mb-3">
                <div className="flex items-center space-x-2">
                  <MailIcon className="w-4 h-4" />
                  <span className="truncate">{client.email || 'No email'}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <PhoneIcon className="w-4 h-4" />
                  <span>{client.phone || 'No phone'}</span>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button 
                  variant="primary" 
                  size="sm" 
                  className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded text-sm flex items-center space-x-1.5"
                >
                  <PhoneIcon className="w-4 h-4" />
                  <span>Call</span>
                </Button>                <Button 
                  variant="primary" 
                  size="sm" 
                  className="!bg-blue-600 hover:!bg-blue-700 !text-white px-3 py-1.5 rounded text-sm flex items-center space-x-1.5 !border-blue-200 shadow-sm !from-blue-600 !to-blue-600 hover:!from-blue-700 hover:!to-blue-700"
                >
                  <ChatIcon className="w-4 h-4" />
                  <span>Chat</span>
                </Button>
                <Button 
                  variant="primary" 
                  size="sm" 
                  className="!bg-purple-600 hover:!bg-purple-700 !text-white px-3 py-1.5 rounded text-sm flex items-center space-x-1.5 !from-purple-600 !to-purple-600 hover:!from-purple-700 hover:!to-purple-700"
                >
                  <MailIcon className="w-4 h-4" />
                  <span>Email</span>
                </Button>
              </div>
            </div>            <div className="relative">
              <button
                className="p-2 rounded-full hover:bg-white/50 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200"
                onClick={() => setShowClientActions((v) => !v)}
                aria-label="Client actions"
              >
                <DotsVerticalIcon className="w-5 h-5 text-gray-600" />
              </button>
              {showClientActions && (
                <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-20 py-1">
                  <button
                    className="flex items-center w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors duration-150"
                    onClick={() => { setShowClientActions(false); onEditClient(client); }}
                  >
                    <PencilAltIcon className="w-4 h-4 mr-2 text-gray-400" />
                    Edit Client
                  </button>
                  <button
                    className="flex items-center w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors duration-150"
                    onClick={() => { setShowClientActions(false); onDeleteClient(); }}
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Delete Client
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Compact Tags Section */}          <div>
            <div className="flex items-center justify-between mb-1.5">              <div className="flex items-center space-x-2">
                <TagIcon className="w-4 h-4 text-gray-400" />
                <h3 className="text-sm font-semibold text-gray-700">Tags</h3>
              </div>
              <Button variant="secondary" size="sm" className="p-1 rounded hover:bg-gray-100">
                <PlusIcon className="w-3 h-3" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {(client.tags || []).map((tag: any) => (
                <span 
                  key={tag.id || tag.name} 
                  className="bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 px-2 py-1 rounded-full text-xs font-medium border border-blue-200"
                >
                  {tag.name}
                </span>
              ))}
              {(!client.tags || client.tags.length === 0) && (
                <span className="text-gray-400 text-sm">No tags assigned</span>
              )}
            </div>
            <Input 
              placeholder="+ Add new tag" 
              className="w-full text-sm border-gray-200 focus:border-blue-500 focus:ring-blue-500" 
            />
          </div>

          {/* Compact Addresses Section */}          <div>            <div className="flex items-center space-x-2 mb-3">
              <LocationMarkerIcon className="w-4 h-4 text-gray-400" />
              <h3 className="text-sm font-semibold text-gray-700">Addresses</h3>
            </div><div className="space-y-2">
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-3 border border-gray-200 hover:shadow-sm transition-shadow duration-200">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-1.5 mb-1">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                      <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Service</span>
                    </div>                    <div className="text-sm font-medium text-gray-900 mb-1">
                      {client.address || <span className="text-gray-400 italic">No street address</span>}
                    </div>
                    <div className="text-sm text-gray-500">
                      {[client.city, client.state, client.zipCode].filter(Boolean).join(', ') || 
                       <span className="text-gray-400 italic">No city/state information</span>}
                    </div>
                  </div>
                  <button
                    className="p-1 rounded hover:bg-white hover:shadow-sm transition-all duration-200"
                    aria-label="Edit Service Address"
                    onClick={() => setShowEditAddressModal(true)}
                  >
                    <PencilAltIcon className="w-3 h-3 text-gray-500" />
                  </button>
                </div>
              </div>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-3 border border-gray-200">
                <div className="flex items-center space-x-1.5 mb-1">
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                  <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Billing</span>
                </div>
                <div className="text-sm text-gray-700">Same as service address</div>
              </div>
            </div>
          </div>

          {/* Compact Collapsible Sections */}          <CollapsibleSection 
            title="Additional Contacts" 
            icon={<UserGroupIcon className="w-4 h-4" />}
          >
            <div className="text-sm text-gray-500 p-3 bg-gray-50 rounded border border-gray-200">
              No additional contacts added yet.
            </div>
          </CollapsibleSection>

          <CollapsibleSection 
            title="Client Notes" 
            icon={<DocumentTextIcon className="w-4 h-4" />}
          >
            <div className="space-y-2">
              <textarea 
                className="w-full p-3 border border-gray-200 rounded text-sm resize-none focus:border-blue-500 focus:ring-blue-500" 
                rows={3} 
                placeholder="Add notes about this client..."
              />
              <Button variant="primary" size="sm" className="bg-blue-600 hover:bg-blue-700 text-sm px-3 py-1.5">
                Save Note
              </Button>
            </div>
          </CollapsibleSection>
        </div>
      </aside>      {/* Optimized Main Content */}
      <main className="flex-1 p-4 lg:p-6">        {/* Optimized Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-6">          <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200 hover:shadow-lg transition-all duration-200 cursor-pointer group">
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-red-500 rounded-lg">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="text-red-600 text-lg font-bold group-hover:scale-110 transition-transform duration-200">
                  ${(client.stats?.pastDue ?? 0).toFixed(2)}
                </div>
              </div>
              <div className="text-sm text-red-700 font-medium">Past Due</div>
              <div className="text-xs text-red-600">Jobs & Invoices</div>
            </div>
          </Card>          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200 hover:shadow-lg transition-all duration-200 cursor-pointer group">
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-yellow-500 rounded-lg">
                  <CurrencyDollarIcon className="w-4 h-4 text-white" />
                </div>
                <div className="text-yellow-700 text-lg font-bold group-hover:scale-110 transition-transform duration-200">
                  ${(client.stats?.due ?? 0).toFixed(2)}
                </div>
              </div>
              <div className="text-sm text-yellow-700 font-medium">Amount Due</div>
              <div className="text-xs text-yellow-600">Jobs & Invoices</div>
            </div>
          </Card>          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200 hover:shadow-lg transition-all duration-200 cursor-pointer group">
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-green-500 rounded-lg">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
                <div className="text-green-700 text-lg font-bold group-hover:scale-110 transition-transform duration-200">
                  ${(client.stats?.totalRevenue ?? 0).toFixed(2)}
                </div>
              </div>
              <div className="text-sm text-green-700 font-medium">Total Revenue</div>
              <div className="text-xs text-green-600">All time</div>
            </div>
          </Card>          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 hover:shadow-lg transition-all duration-200 cursor-pointer group">
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-blue-500 rounded-lg">
                  <ClipboardListIcon className="w-4 h-4 text-white" />
                </div>
                <div className="text-blue-700 text-lg font-bold group-hover:scale-110 transition-transform duration-200">
                  {client.stats?.estimates ?? 0}
                </div>
              </div>
              <div className="text-sm text-blue-700 font-medium">Estimates</div>
              <div className="text-xs text-blue-600">Total count</div>
            </div>
          </Card>
        </div>        {/* Optimized Tabs */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">            <div className="flex space-x-2">
              {tabList.map((tab) => (
                <button
                  key={tab.label}
                  className={`px-3 py-2 rounded-lg font-medium text-sm transition-all duration-200 whitespace-nowrap flex items-center space-x-1.5 ${
                    activeTab === tab.label 
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25 transform scale-105' 
                      : 'text-gray-600 hover:bg-white hover:text-gray-900 hover:shadow-sm'
                  }`}
                  onClick={() => setActiveTab(tab.label)}
                >
                  <span>{tab.label}</span>                  {tab.count !== undefined && (
                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                      activeTab === tab.label 
                        ? 'bg-white/20 text-white' 
                        : 'bg-gray-200 text-gray-600'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                  {tab.icon && tab.icon}
                </button>
              ))}
            </div>
              {/* Optimized Create New Dropdown */}
            <div className="relative flex items-center" ref={dropdownRef}>
              <Button
                variant="primary"
                size="md"
                className="flex items-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 text-sm"
                onClick={() => setShowDropdown((v) => !v)}
                aria-haspopup="true"
                aria-expanded={showDropdown}
              >
                <PlusIcon className="w-4 h-4 mr-1.5" />
                <span>Create</span>
                <ChevronDownIcon className="w-3 h-3 ml-1.5" />
              </Button>
              {showDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-xl z-30 py-1 animate-in slide-in-from-top-2 duration-200" style={{ top: '100%' }}>                  <div className="px-3 py-2 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Quick Actions</p>
                  </div>                  {[
                    { label: 'Lead', icon: <UserGroupIcon className="w-4 h-4" />, href: `/leads/new?clientId=${client.id}`, color: 'text-purple-600' },
                    { label: 'Estimate', icon: <ClipboardListIcon className="w-4 h-4" />, href: `/estimates/new?clientId=${client.id}`, color: 'text-blue-600' },
                    { label: 'Job', icon: <OfficeBuildingIcon className="w-4 h-4" />, href: `/jobs/new?clientId=${client.id}`, color: 'text-green-600' },
                    { label: 'Invoice', icon: <DocumentTextIcon className="w-4 h-4" />, href: `/invoices/new?clientId=${client.id}`, color: 'text-orange-600' },
                    { label: 'Message', icon: <ChatIcon className="w-4 h-4" />, href: `/messages/new?clientId=${client.id}`, color: 'text-indigo-600' },
                    { label: 'Address', icon: <LocationMarkerIcon className="w-4 h-4" />, href: `/addresses/new?clientId=${client.id}`, color: 'text-red-600' },
                    { label: 'Service Plan', icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M12 8v4l3 3" /><circle cx="12" cy="12" r="10" /></svg>, href: `/service-plans/new?clientId=${client.id}`, color: 'text-teal-600' }
                  ].map((item) => (
                    <button
                      key={item.label}
                      className="flex items-center w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 transition-all duration-150 group"
                      onClick={() => { setShowDropdown(false); window.location.href = item.href; }}
                    >
                      <span className={`${item.color} group-hover:scale-110 transition-transform duration-150`}>
                        {item.icon}
                      </span>
                      <span className="ml-2 font-medium">{item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>          {/* Optimized Tab Content */}
          <div className="p-4">            {activeTab === 'Jobs' && (
              <div className="space-y-2">
                {client.jobs && client.jobs.length > 0 ? (
                  <Table columns={jobColumns} data={client.jobs} />
                ) : (                  <div className="text-center py-6 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <OfficeBuildingIcon className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm font-medium">No jobs yet</p>
                    <p className="text-gray-400 text-xs mb-4">Create your first job to get started</p>
                    <Button 
                      variant="primary" 
                      size="sm"
                      onClick={() => window.location.href = `/jobs/new?clientId=${client.id}`}
                      className="inline-flex items-center space-x-2"
                    >
                      <PlusIcon className="w-4 h-4" />
                      <span>Create New Job</span>
                    </Button>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'Invoices' && (
              <div className="space-y-2">
                {client.invoices && client.invoices.length > 0 ? (
                  <Table columns={invoiceColumns} data={client.invoices} />
                ) : (
                  <div className="text-center py-6 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <DocumentTextIcon className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm font-medium">No invoices yet</p>
                    <p className="text-gray-400 text-xs">Create your first invoice to get started</p>
                  </div>
                )}
              </div>            )}
            {activeTab === 'Estimates' && (
              <div className="space-y-2">
                {client.estimates && client.estimates.length > 0 ? (
                  <Table columns={estimateColumns} data={client.estimates} />
                ) : (
                  <div className="text-center py-6 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <ClipboardListIcon className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm font-medium">No estimates yet</p>
                    <p className="text-gray-400 text-xs">Create your first estimate to get started</p>
                  </div>
                )}
              </div>            )}
            {activeTab === 'Payments' && (
              <div className="space-y-2">
                {client.payments && client.payments.length > 0 ? (
                  <Table columns={paymentColumns} data={client.payments} />
                ) : (
                  <div className="text-center py-6 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <CreditCardIcon className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm font-medium">No payments yet</p>
                    <p className="text-gray-400 text-xs">Create your first payment to get started</p>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'Addresses' && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Input
                    type="text"
                    placeholder="Search addresses..."
                    className="w-64 text-sm border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
                <Table 
                  columns={addressColumns} 
                  data={[{
                    name: client.name,
                    address: client.address,
                    city: client.city,
                    state: client.state,
                    zipCode: client.zipCode,
                    jobCount: client.jobs?.length || 0,
                    total: client.stats?.totalRevenue || 0,
                    due: client.stats?.due || 0,
                    pastDue: client.stats?.pastDue || 0
                  }]} 
                />
              </div>
            )}            {activeTab !== 'Jobs' && activeTab !== 'Invoices' && activeTab !== 'Addresses' && activeTab !== 'Estimates' && activeTab !== 'Payments' && (
              <div className="text-center py-12 bg-gray-50 rounded-lg">
                <div className="text-gray-400 text-4xl mb-3">🚧</div>
                <p className="text-gray-500 text-sm font-medium">Coming Soon</p>
                <p className="text-gray-400 text-xs">This feature is under development</p>
              </div>
            )}
          </div>
        </div>
      </main>{/* Enhanced Delete Confirmation Modal */}
      <Dialog open={showDeleteModal} onClose={() => setShowDeleteModal(false)} className="fixed z-50 inset-0 overflow-y-auto">
        <div className="flex items-center justify-center min-h-screen px-4">
          {/* Enhanced Overlay */}
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" aria-hidden="true" />
          <Dialog.Panel className="bg-white rounded-2xl shadow-2xl max-w-md w-full z-50 p-8 relative transform transition-all">
            <div className="flex items-center justify-center mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                <ExclamationIcon className="w-8 h-8 text-red-600" />
              </div>
            </div>
            <Dialog.Title className="text-xl font-bold text-center text-gray-900 mb-3">
              Delete Client
            </Dialog.Title>
            <Dialog.Description className="text-center text-gray-600 mb-8 leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-gray-900">{client.name}</span>? 
              <br />
              <span className="text-sm text-red-600">This action cannot be undone.</span>
            </Dialog.Description>
            <div className="flex space-x-4">
              <Button 
                variant="secondary" 
                onClick={() => setShowDeleteModal(false)} 
                disabled={deleting}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 rounded-xl transition-colors duration-200"
              >
                Cancel
              </Button>
              <Button 
                variant="danger" 
                onClick={confirmDeleteClient} 
                loading={deleting}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-3 rounded-xl transition-colors duration-200"
              >
                {deleting ? 'Deleting...' : 'Delete Client'}
              </Button>
            </div>
          </Dialog.Panel>
        </div>
      </Dialog>      {/* Enhanced Edit Address Modal */}
      {showEditAddressModal && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowEditAddressModal(false)} />
          <div className="relative bg-white w-full max-w-lg h-full shadow-2xl z-[110] flex flex-col animate-in slide-in-from-right duration-300">
            {/* Enhanced Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-600 rounded-lg">
                  <LocationMarkerIcon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Edit Address</h2>
                  <p className="text-sm text-gray-600">Update service address details</p>
                </div>
              </div>
              <button 
                className="p-2 hover:bg-white/50 rounded-lg transition-colors duration-200" 
                onClick={() => setShowEditAddressModal(false)}
              >
                <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
              {/* Enhanced Form */}
            <div className="p-6 flex-1 overflow-y-auto space-y-6">
              {/* Address Autocomplete */}
              <div>
                <AddressAutocomplete
                  value={addressForm.fullAddress}
                  onChange={(e) => setAddressForm(f => ({ ...f, fullAddress: e.target.value }))}
                  onAddressSelect={(addressDetails: AddressDetails) => {
                    setAddressForm(f => ({
                      ...f,
                      fullAddress: addressDetails.fullAddress,
                      address: addressDetails.streetAddress,
                      city: addressDetails.city,
                      state: addressDetails.state,
                      zipCode: addressDetails.postalCode,
                      country: addressDetails.country,
                    }));
                  }}
                  label="Address"
                  placeholder="Start typing an address..."
                  name="address"
                  required
                  apiKey={PLACES_API_KEY}
                  className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-lg"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Start typing to see address suggestions, or manually edit the fields below
                </p>
              </div>
              
              {/* Manual Override Fields */}
              <div className="border-t border-gray-200 pt-6">
                <h4 className="text-sm font-semibold text-gray-700 mb-4">Manual Override (Optional)</h4>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Street Address</label>
                  <Input 
                    value={addressForm.address} 
                    onChange={e => setAddressForm(f => ({ ...f, address: e.target.value }))} 
                    className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-lg" 
                    placeholder="Enter street address"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Unit/Apt</label>
                    <Input 
                      value={addressForm.unit} 
                      onChange={e => setAddressForm(f => ({ ...f, unit: e.target.value }))} 
                      className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-lg" 
                      placeholder="Unit #"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">City</label>
                    <Input 
                      value={addressForm.city} 
                      onChange={e => setAddressForm(f => ({ ...f, city: e.target.value }))} 
                      className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-lg" 
                      placeholder="City"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Province/State</label>
                    <Input 
                      value={addressForm.state} 
                      onChange={e => setAddressForm(f => ({ ...f, state: e.target.value }))} 
                      className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-lg" 
                      placeholder="Province"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Postal Code</label>
                    <Input 
                      value={addressForm.zipCode} 
                      onChange={e => setAddressForm(f => ({ ...f, zipCode: e.target.value }))} 
                      className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-lg" 
                      placeholder="Postal Code"
                    />
                  </div>
                </div>
                
                <div className="mt-4">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Country</label>
                  <Input 
                    value={addressForm.country} 
                    onChange={e => setAddressForm(f => ({ ...f, country: e.target.value }))} 
                    className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-lg" 
                    placeholder="Country"
                  />
                </div>
              </div>
            </div>
            
            {/* Enhanced Footer */}
            <div className="flex space-x-4 p-6 border-t border-gray-200 bg-gray-50">
              <Button 
                variant="secondary" 
                onClick={() => setShowEditAddressModal(false)}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 rounded-xl transition-colors duration-200"
              >
                Cancel
              </Button>              <Button
                variant="primary"
                onClick={async () => {
                  try {
                    // Only send the required client fields for validation
                    const updatePayload = {
                      name: client?.name || '',
                      email: client?.email || undefined,
                      phone: client?.phone || undefined,
                      address: addressForm.address || undefined,
                      unit: addressForm.unit || undefined,
                      city: addressForm.city || undefined,
                      state: addressForm.state || undefined,
                      zipCode: addressForm.zipCode || undefined,
                      country: addressForm.country || undefined,
                      notes: client?.notes || undefined,
                    };                    await api.put(`/clients/${client.id}`, updatePayload);
                    // Refetch client data after update
                    const res = await api.get(`/clients/${client.id}`);
                    setClient(res.data.data);
                    setShowEditAddressModal(false);
                    toastService.success('Address updated successfully');
                  } catch (err: any) {
                    const errorMsg = err?.response?.data?.message || 'Failed to update address';
                    toastService.error(errorMsg);
                    console.error('Update error:', err);
                  }
                }}
                className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium py-3 rounded-xl transition-colors duration-200"
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Client Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[95vh] overflow-hidden shadow-2xl transform transition-all">
            <div className="bg-gradient-to-r from-green-600 to-teal-600 text-white p-8">
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="p-3 bg-white bg-opacity-20 rounded-xl mr-4">
                    <PencilAltIcon className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">Edit Client</h2>
                    <p className="text-green-100 mt-1">Update client details</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsEditModalOpen(false)}
                  className="text-white hover:bg-white hover:bg-opacity-20 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-green-600 rounded-xl p-2"
                >
                  <XIcon className="w-8 h-8" />
                </button>
              </div>
            </div>            <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
              <div className="p-8">
                <ClientForm
                  formData={formData}
                  onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFormData({ ...formData, [e.target.name]: e.target.value })}
                  onCheckboxChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, [e.target.name]: e.target.checked })}
                  onSubmit={(e: React.FormEvent) => {
                    e.preventDefault();
                    // Handle form submission logic
                    setIsEditModalOpen(false);
                  }}
                  onCancel={() => setIsEditModalOpen(false)}
                  onClear={() => setFormData({
                    firstName: '',
                    lastName: '',
                    companyName: '',
                    phone: '',
                    phoneExt: '',
                    secondaryPhone: '',
                    secondaryPhoneExt: '',
                    email: '',
                    adSource: '',
                    allowBilling: false,
                    address: '',
                    unit: '',
                    city: '',
                    region: '',
                    postalCode: '',
                    country: '',
                    mapLocation: '',
                  })}
                  isEditing={true}
                  apiKey={PLACES_API_KEY}
                  onAddressSelect={(addressDetails: AddressDetails) => {
                    setFormData(prev => ({
                      ...prev,
                      address: addressDetails.streetAddress,
                      city: addressDetails.city,
                      region: addressDetails.state,
                      postalCode: addressDetails.postalCode,
                      country: addressDetails.country,
                    }));
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientDetails;
