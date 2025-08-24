import React, { useState, useEffect } from 'react';
import { Table } from '../components/Table';
import { Button } from '../components/Button';
import { api } from '../utils/apiConfig';
import { toast } from 'react-toastify';
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/outline';
import TaxRateModal from '../components/TaxRateModal';

interface TaxRate {
  id: number;
  name: string;
  rate: number;
  description?: string;
  isDefault: boolean;
  isActive: boolean;
}

const TaxSettings: React.FC = () => {
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentTaxRate, setCurrentTaxRate] = useState<TaxRate | null>(null);

  const fetchTaxRates = async () => {
    try {
      const response = await api.get('/tax-rates');
      setTaxRates(response.data.data || []);
    } catch (error) {
      toast.error('Failed to load tax rates');
      console.error('Error fetching tax rates:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTaxRates();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this tax rate?')) return;

    try {
      await api.delete(`/tax-rates/${id}`);
      toast.success('Tax rate deleted successfully');
      fetchTaxRates();
    } catch (error) {
      toast.error('Failed to delete tax rate');
      console.error('Error deleting tax rate:', error);
    }
  };  const handleSetDefault = async (taxRate: TaxRate) => {
    try {
      // First, clear all default tax rates
      const taxRates = await api.get('/tax-rates');
      const currentDefaults = (taxRates.data.data || []).filter((tr: TaxRate) => tr.isDefault);
      
      // Clear defaults
      await Promise.all(currentDefaults.map((tr: TaxRate) => 
        api.put(`/tax-rates/${tr.id}`, {
          ...tr,
          isDefault: false
        })
      ));

      // Set new default
      await api.put(`/tax-rates/${taxRate.id}`, {
        name: taxRate.name,
        rate: taxRate.rate,
        description: taxRate.description || '',
        isActive: taxRate.isActive,
        isDefault: true
      });

      toast.success(`${taxRate.name} set as default tax rate`);
      fetchTaxRates();
    } catch (error) {
      toast.error('Failed to set default tax rate');
      console.error('Error setting default tax rate:', error);
    }
  };
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Tax Settings</h1>
        <Button
          variant="primary"
          onClick={() => setShowAddModal(true)}
          className="bg-[#FFD600] text-black hover:bg-[#FFDD33]"
        >
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Tax Rate
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={[
            { header: 'Name', accessor: (item: TaxRate) => item.name },
            { 
              header: 'Rate', 
              accessor: (item: TaxRate) => `${item.rate}%` 
            },
            { 
              header: 'Description', 
              accessor: (item: TaxRate) => item.description || '-'
            },
            {
              header: 'Default',
              accessor: (item: TaxRate) => (
                <span className={`px-2 py-1 rounded-full ${
                  item.isDefault ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  {item.isDefault ? 'Yes' : 'No'}
                </span>
              )
            },
            {
              header: 'Status',
              accessor: (item: TaxRate) => (
                <span className={`px-2 py-1 rounded-full ${
                  item.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {item.isActive ? 'Active' : 'Inactive'}
                </span>
              )
            },
            {
              header: 'Actions',
              accessor: (item: TaxRate) => (
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      setCurrentTaxRate(item);
                      setShowEditModal(true);
                    }}
                    className="p-1 text-blue-600 hover:text-blue-800"
                    title="Edit"
                  >
                    <PencilIcon className="w-5 h-5" />
                  </button>
                  {!item.isDefault && (
                    <button
                      onClick={() => handleSetDefault(item)}
                      className="p-1 text-green-600 hover:text-green-800"
                      title="Set as Default"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1 text-red-600 hover:text-red-800"
                    title="Delete"
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              )
            }
          ]}
          data={taxRates}
          isLoading={isLoading}
        />
      </div>

      {/* Add Tax Rate Modal */}
      <TaxRateModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={fetchTaxRates}
        mode="add"
      />

      {/* Edit Tax Rate Modal */}
      <TaxRateModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onSave={fetchTaxRates}
        taxRate={currentTaxRate}
        mode="edit"
      />
    </div>
  );
};

export default TaxSettings;
