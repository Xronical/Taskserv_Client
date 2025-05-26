import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Table } from '../components/Table';
import { Input } from '../components/Input';
import { ChevronDownIcon, PhoneIcon, ChatIcon, PlusIcon, DotsVerticalIcon, PencilAltIcon } from '@heroicons/react/outline';
import { api, clientAPI } from '../utils/apiConfig';
import { Dialog } from '@headlessui/react';
import { ExclamationIcon } from '@heroicons/react/outline';
import { toastService } from '../utils/toast';

const tabList = [
  { label: 'Jobs', count: 1 },
  { label: 'Estimates', count: 0 },
  { label: 'Invoices', count: 0 },
  { label: 'Addresses', count: 1 },
  { label: 'Calls' },
  { label: 'More', icon: <ChevronDownIcon className="w-4 h-4 inline" /> },
];

const jobColumns = [
  { header: 'Job ID', accessor: (job: any) => <a href={"/jobs/" + job.id} className="text-blue-600 hover:underline">{job.id}</a> },
  { header: 'Contact Name', accessor: (job: any) => job.jobContactName || job.client?.name || '-' },
  { header: 'Schedule', accessor: (job: any) => (
    <div>
      <div>Start: {job.scheduledAt ? new Date(job.scheduledAt).toLocaleString() : '-'}</div>
      {job.endTime && <div>End: {new Date(job.endTime).toLocaleString()}</div>}
    </div>
  ) }, 
  { header: 'Contact Phone', accessor: (job: any) => job.jobContactPhone || job.client?.phone || '-' },
  { header: 'Address', accessor: (job: any) => job.jobAddress || job.client?.address || '-' },
  { header: 'City', accessor: (job: any) => job.jobCity || job.client?.city || '-' },
  { header: 'State', accessor: (job: any) => job.jobState || job.client?.state || '-' },
  { header: 'Zipcode', accessor: (job: any) => job.jobZipCode || job.client?.zipCode || '-' },
  { header: 'Status', accessor: (job: any) => job.status },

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

const CollapsibleSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-4">
      <button
        className="w-full flex justify-between items-center py-2 px-2 text-left font-medium text-gray-700 hover:bg-gray-100 rounded"
        onClick={() => setOpen((v) => !v)}
      >
        <span>{title}</span>
        <ChevronDownIcon className={`w-5 h-5 transform transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="pl-2 pt-2">{children}</div>}
    </div>
  );
};

const ClientDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [client, setClient] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(() => {
    // Try to restore tab from localStorage
    return localStorage.getItem('clientDetailsActiveTab') || 'Jobs';
  });
  const [showDropdown, setShowDropdown] = useState(false);
  const [showActionsDropdown, setShowActionsDropdown] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showEditAddressModal, setShowEditAddressModal] = useState(false);
  const [showClientActions, setShowClientActions] = useState(false);
  const [addressForm, setAddressForm] = useState({
    address: client?.address || '',
    unit: client?.unit || '',
    city: client?.city || '',
    state: client?.state || '',
    zipCode: client?.zipCode || '',
    country: client?.country || 'Canada',
  });
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Edit handler: navigate to edit page
  const onEditClient = () => {
    window.location.href = `/clients/${id}/edit`;
  };
  // Delete handler: open modal
  const onDeleteClient = () => {
    setShowDeleteModal(true);
  };  // Confirm delete
  const confirmDeleteClient = async () => {
    setDeleting(true);
    setError(null);
    try {      console.log(`Deleting client with ID: ${id}`);
      const response = await clientAPI.delete(id);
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
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDropdown]);  useEffect(() => {
    setLoading(true);
    clientAPI.getById(id)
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
        
        console.log('Job data sample:', clientData.jobs?.[0]);
        setClient(clientData);
      })
      .catch(err => setError('Failed to load client'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    setAddressForm({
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
    <div className="flex flex-col md:flex-row min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-full md:w-80 bg-white border-r border-gray-200 p-6 flex-shrink-0">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-2xl font-bold text-gray-900">{client.name}</h2>
            <div className="relative flex items-center">
              <button
                className="p-2 rounded-full hover:bg-gray-100 focus:outline-none"
                onClick={() => setShowClientActions((v) => !v)}
                aria-label="Client actions"
              >
                <DotsVerticalIcon className="w-6 h-6 text-gray-500" />
              </button>
              {showClientActions && (
                <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded shadow-lg z-20">
                  <button
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => { setShowClientActions(false); onEditClient(); }}
                  >
                    Edit Client
                  </button>
                  <button
                    className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                    onClick={() => { setShowClientActions(false); onDeleteClient(); }}
                  >
                    Delete Client
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2 mb-2">
            <span className="text-gray-600">{client.phone || 'N/A'}</span>
            <Button variant="secondary" size="sm" className="p-2"><PhoneIcon className="w-5 h-5" /></Button>
            <Button variant="secondary" size="sm" className="p-2"><ChatIcon className="w-5 h-5" /></Button>
          </div>
        </div>
        {/* Tags */}
        <div className="mb-6">
          <div className="flex items-center mb-2">
            <span className="font-medium text-gray-700 mr-2">Tags:</span>
            {(client.tags || []).map((tag: any) => (
              <span key={tag.id || tag.name} className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs mr-1">{tag.name}</span>
            ))}
            <Button variant="secondary" size="sm" className="ml-2 p-1"><PlusIcon className="w-4 h-4" /></Button>
          </div>
          <Input placeholder="+ Add Tag" className="w-full text-xs" />
        </div>
        {/* Addresses Section */}
        <div className="mb-6">
          <div className="flex items-center mb-2">
            <span className="font-medium text-gray-700 mr-2">Addresses</span>
          </div>
          <div className="mb-2 flex items-center justify-between bg-gray-50 rounded p-2 border">
            <div>
              <div className="text-xs text-gray-500 font-semibold mb-1">Service address</div>
              <div className="text-sm text-gray-900">
                {client.address}
                <div className="text-xs text-gray-500">{[client.city, client.state, client.zipCode].filter(Boolean).join(', ')}</div>
              </div>
            </div>
            <button
              className="p-1 rounded hover:bg-gray-200"
              aria-label="Edit Service Address"
              onClick={() => setShowEditAddressModal(true)}
            >
              <PencilAltIcon className="w-5 h-5 text-gray-500" />
            </button>
          </div>
          <div className="mb-2 flex items-center justify-between bg-gray-50 rounded p-2 border">
            <div>
              <div className="text-xs text-gray-500 font-semibold mb-1">Billing address</div>
              <div className="text-sm text-gray-900">Same as service address</div>
            </div>
          </div>
        </div>        {/* Collapsible Sections */}
        <CollapsibleSection title="Additional contacts">
          <div className="text-sm text-gray-500">No additional contacts.</div>
        </CollapsibleSection>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6">
        {/* Top Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="text-center py-4">
            <div className="text-xs text-gray-500 mb-1">Past Due (Jobs & Invoices)</div>
            <div className="text-lg font-bold">${(client.stats?.pastDue ?? 0).toFixed(2)}</div>
          </Card>
          <Card className="text-center py-4">
            <div className="text-xs text-gray-500 mb-1">Due (Jobs & Invoices)</div>
            <div className="text-lg font-bold">${(client.stats?.due ?? 0).toFixed(2)}</div>
          </Card>
          <Card className="text-center py-4">
            <div className="text-xs text-gray-500 mb-1">Total Revenue</div>
            <div className="text-lg font-bold">${(client.stats?.totalRevenue ?? 0).toFixed(2)}</div>
          </Card>
          <Card className="text-center py-4">
            <div className="text-xs text-gray-500 mb-1">Estimates</div>
            <div className="text-lg font-bold">{client.stats?.estimates ?? 0}</div>
          </Card>
        </div>
        {/* Tabs */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex space-x-2 overflow-x-auto">
            {tabList.map((tab) => (
              <button
                key={tab.label}
                className={`px-4 py-2 rounded-t-md font-medium text-sm border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.label ? 'border-blue-600 text-blue-700 bg-white' : 'border-transparent text-gray-600 bg-gray-100 hover:bg-gray-200'}`}
                onClick={() => setActiveTab(tab.label)}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className="ml-1 text-xs font-semibold">({tab.count})</span>
                )}
                {tab.icon && tab.icon}
              </button>
            ))}
          </div>
          {/* Create New Dropdown: fix so button is always visible */}
          <div className="relative flex items-center" ref={dropdownRef}>
            <Button
              variant="primary"
              size="md"
              className="flex items-center bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-full px-6 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[150px] z-30"
              onClick={() => setShowDropdown((v) => !v)}
              aria-haspopup="true"
              aria-expanded={showDropdown}
            >
              <span className="mr-2">Create new</span>
              <ChevronDownIcon className="w-4 h-4 ml-1" />
            </Button>
            {showDropdown && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-lg z-20 py-2" style={{ top: '100%' }}>
                <button
                  className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 gap-2"
                  onClick={() => { setShowDropdown(false); window.location.href = `/leads/new?clientId=${id}`; }}
                >
                  {/* Lead icon */}
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M17 20h5v-2a3 3 0 00-5.356-1.857" /><path d="M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                  Lead
                </button>
                <button
                  className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 gap-2"
                  onClick={() => { setShowDropdown(false); window.location.href = `/estimates/new?clientId=${id}`; }}
                >
                  {/* Estimate icon */}
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M9 17v-2a2 2 0 012-2h2a2 2 0 012 2v2m-6 0h6" /><path d="M9 7h6" /></svg>
                  Estimate
                </button>
                <button
                  className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 gap-2"
                  onClick={() => { setShowDropdown(false); window.location.href = `/jobs/new?clientId=${id}`; }}
                >
                  {/* Job icon */}
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M9 17v-2a2 2 0 012-2h2a2 2 0 012 2v2m-6 0h6" /><path d="M9 7h6" /></svg>
                  Job
                </button>
                <button
                  className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 gap-2"
                  onClick={() => { setShowDropdown(false); window.location.href = `/invoices/new?clientId=${id}`; }}
                >
                  {/* Invoice icon */}
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>
                  Invoice
                </button>
                <button
                  className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 gap-2"
                  onClick={() => { setShowDropdown(false); window.location.href = `/messages/new?clientId=${id}`; }}
                >
                  {/* Message icon */}
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
                  Message
                </button>
                <button
                  className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 gap-2"
                  onClick={() => { setShowDropdown(false); window.location.href = `/addresses/new?clientId=${id}`; }}
                >
                  {/* Address icon */}
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M17.657 16.657L13.414 12.414a4 4 0 10-1.414 1.414l4.243 4.243a1 1 0 001.414-1.414z" /><path d="M15 11a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                  Address
                </button>
                <button
                  className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 gap-2"
                  onClick={() => { setShowDropdown(false); window.location.href = `/service-plans/new?clientId=${id}`; }}
                >
                  {/* Service Plan icon */}
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M12 8v4l3 3" /><circle cx="12" cy="12" r="10" /></svg>
                  Service Plan
                </button>
              </div>
            )}
          </div>
        </div>
        {/* Tab Content */}
        <div className="bg-white rounded-lg shadow p-4">
          {activeTab === 'Jobs' && (
            <Table columns={jobColumns} data={client.jobs || []} />
          )}
          {activeTab === 'Invoices' && (
            <Table columns={invoiceColumns} data={client.invoices || []} />
          )}
          {activeTab !== 'Jobs' && activeTab !== 'Invoices' && (
            <div className="text-gray-500 text-center py-12">No data for this tab.</div>
          )}
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteModal} onClose={() => setShowDeleteModal(false)} className="fixed z-50 inset-0 overflow-y-auto">
        <div className="flex items-center justify-center min-h-screen px-4">
          {/* Overlay */}
          <div className="fixed inset-0 bg-black opacity-30" aria-hidden="true" />
          <Dialog.Panel className="bg-white rounded-lg shadow-xl max-w-sm w-full z-50 p-6 relative">
            <div className="flex items-center mb-4">
              <ExclamationIcon className="w-8 h-8 text-red-500 mr-2" />
              <Dialog.Title className="text-lg font-bold">Delete Client</Dialog.Title>
            </div>
            <Dialog.Description className="mb-4 text-gray-700">
              Are you sure you want to delete <span className="font-semibold">{client.name}</span>? This action cannot be undone.
            </Dialog.Description>
            <div className="flex justify-end space-x-2">
              <Button variant="secondary" onClick={() => setShowDeleteModal(false)} disabled={deleting}>
                Cancel
              </Button>
              <Button variant="danger" onClick={confirmDeleteClient} loading={deleting}>
                {deleting ? 'Deleting...' : 'Delete'}
              </Button>
            </div>
          </Dialog.Panel>
        </div>
      </Dialog>

      {/* Edit Address Modal (right side) */}
      {showEditAddressModal && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div className="fixed inset-0 bg-black opacity-30" onClick={() => setShowEditAddressModal(false)} />
          <div className="relative bg-white w-full max-w-md h-full shadow-xl z-50 flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-bold">Address</h2>
              <button className="p-2" onClick={() => setShowEditAddressModal(false)}>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-4 flex-1 overflow-y-auto">
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Address</label>
                <Input value={addressForm.address} onChange={e => setAddressForm(f => ({ ...f, address: e.target.value }))} className="w-full" />
              </div>
              <div className="mb-4 flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Unit</label>
                  <Input value={addressForm.unit} onChange={e => setAddressForm(f => ({ ...f, unit: e.target.value }))} className="w-full" />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">City</label>
                  <Input value={addressForm.city} onChange={e => setAddressForm(f => ({ ...f, city: e.target.value }))} className="w-full" />
                </div>
              </div>
              <div className="mb-4 flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Province</label>
                  <Input value={addressForm.state} onChange={e => setAddressForm(f => ({ ...f, state: e.target.value }))} className="w-full" />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Postal Code</label>
                  <Input value={addressForm.zipCode} onChange={e => setAddressForm(f => ({ ...f, zipCode: e.target.value }))} className="w-full" />
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Country</label>
                <Input value={addressForm.country} onChange={e => setAddressForm(f => ({ ...f, country: e.target.value }))} className="w-full" />
              </div>
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <Button variant="secondary" onClick={() => setShowEditAddressModal(false)}>Cancel</Button>
              <Button
                variant="primary"
                onClick={async () => {
                  try {
                    await api.put(`/clients/${id}`, {
                      ...client,
                      address: addressForm.address,
                      unit: addressForm.unit,
                      city: addressForm.city,
                      state: addressForm.state,
                      zipCode: addressForm.zipCode,
                      country: addressForm.country,
                    });
                    // Refetch client data after update
                    const res = await api.get(`/clients/${id}`);
                    setClient(res.data.data);
                    setShowEditAddressModal(false);
                  } catch (err: any) {
                    if (err?.response?.data) {
                      console.error('Update error:', err.response.data);
                      alert('Failed to update address.\n' + JSON.stringify(err.response.data, null, 2));
                    } else {
                      alert('Failed to update address.');
                    }
                  }
                }}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientDetails;
