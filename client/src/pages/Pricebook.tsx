import React, { useState, useEffect, useRef } from 'react';
import { Button, Card, Table, Input, Tooltip } from '../components';
import { pricebookAPI, api } from '../utils/apiConfig';
import { toastService as toast } from '../utils/toast';
import { formatCurrency } from '../utils/formatters';
import { 
  PlusIcon, FilterIcon, CheckIcon, XIcon, PencilIcon, TrashIcon, 
  CubeIcon, TagIcon, ChartBarIcon, ExclamationCircleIcon, 
  BadgeCheckIcon, ArrowsExpandIcon, SearchIcon
} from '@heroicons/react/outline';

// Types
interface PricebookItem {
  id: number;
  name: string;
  description: string | null;
  price: number;
  cost: number;
  type: string;
  category: string | null;
  modelNumber: string | null;
  brand: string | null;
  isBookable: boolean;
  isInventoried: boolean;
  isTaxable: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  inventory: InventoryItem[];
}

interface InventoryItem {
  id: number;
  name: string;
  quantity: number;
  companyId: number;
  pricebookItemId: number | null;
}

interface FormData {
  id?: number;
  name: string;
  description: string;
  price: number;
  cost: number;
  type: string;
  category: string;
  modelNumber: string;
  brand: string;
  isBookable: boolean;
  isInventoried: boolean;
  isTaxable: boolean;
}

// Pagination settings
type PaginationOption = 10 | 25 | 50;
const paginationOptions: PaginationOption[] = [10, 25, 50];

// Initial state for empty form
const initialFormState: FormData = {
  name: '',
  description: '',
  price: 0,
  cost: 0,
  type: 'Service',
  category: '',
  modelNumber: '',
  brand: '',
  isBookable: false,
  isInventoried: false,
  isTaxable: true,
};

const PricebookPage: React.FC = () => {
  // State variables
  const [items, setItems] = useState<PricebookItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<PricebookItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<FormData>(initialFormState);
  const [isEditing, setIsEditing] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<PaginationOption>(25);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);

  // Fetch pricebook items on component mount
  useEffect(() => {
    fetchPricebookItems();
    fetchMetadata();
  }, []);
  // Filter pricebook items when filters change
  useEffect(() => {
    applyFilters();
  }, [items, searchTerm, typeFilter, categoryFilter]);

  // Fetch pricebook items from API
  const fetchPricebookItems = async () => {
    setIsLoading(true);
    try {
      console.log('Fetching pricebook items');
      const response = await pricebookAPI.getAll();
      const receivedItems = response.data;
      
      console.log('Received items:', receivedItems.length);
      
      // Ensure each item has an inventory array, even if it's empty
      const itemsWithInventory = receivedItems.map((item: PricebookItem) => ({
        ...item,
        inventory: item.inventory || []
      }));
      
      setItems(itemsWithInventory);
      setFilteredItems(itemsWithInventory);
      console.log('Items set in state:', itemsWithInventory.length);
    } catch (error) {
      console.error('Error fetching pricebook items:', error);
      toast.error('Failed to load pricebook items');
    } finally {
      setIsLoading(false);
    }
  };  // Fetch metadata (categories, types, brands)
  const fetchMetadata = async () => {
    try {
      const response = await pricebookAPI.getMetadata();
      
      setCategories(response.data.categories || []);
      setTypes(response.data.types || []);
      setBrands(response.data.brands || []);
    } catch (error) {
      console.error('Error fetching metadata:', error);
    }
  };

  // Apply search and filters
  const applyFilters = () => {
    let result = [...items];
    
    // Apply search term
    if (searchTerm) {
      const lowercaseSearch = searchTerm.toLowerCase();
      result = result.filter(item => 
        item.name.toLowerCase().includes(lowercaseSearch) ||
        (item.description && item.description.toLowerCase().includes(lowercaseSearch)) ||
        (item.modelNumber && item.modelNumber.toLowerCase().includes(lowercaseSearch)) ||
        (item.brand && item.brand.toLowerCase().includes(lowercaseSearch))
      );
    }
    
    // Apply type filter
    if (typeFilter !== 'All') {
      result = result.filter(item => item.type === typeFilter);
    }
    
    // Apply category filter
    if (categoryFilter !== 'All') {
      result = result.filter(item => item.category === categoryFilter);
    }
    
    setFilteredItems(result);
    setCurrentPage(1); // Reset to first page when filters change
  };

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle checkbox change
  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: checked
    }));
  };

  // Handle numeric input change with validation
  const handleNumericInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const numericValue = value === '' ? 0 : parseFloat(value);
    
    if (!isNaN(numericValue)) {
      setFormData(prev => ({
        ...prev,
        [name]: numericValue
      }));
    }
  };
  // Add validation errors state
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    const errors: Record<string, string> = {};
    
    if (!formData.name.trim()) {
      errors.name = 'Name is required';
    } else if (formData.name.length > 100) {
      errors.name = 'Name must be less than 100 characters';
    }
    
    if (formData.price < 0) {
      errors.price = 'Price cannot be negative';
    }
    
    if (formData.cost < 0) {
      errors.cost = 'Cost cannot be negative';
    }
    
    // Check if there are any validation errors
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }
    
    // Clear validation errors
    setValidationErrors({});
    
    const submitData = {
      ...formData,
      description: formData.description || null,
      category: formData.category || null,
      modelNumber: formData.modelNumber || null,
      brand: formData.brand || null
    };    try {
      if (isEditing && formData.id) {
        // Update existing item
        await pricebookAPI.update(formData.id, submitData);
        toast.success('Item updated successfully');
      } else {
        // Create new item
        await pricebookAPI.create(submitData);
        toast.success('Item added successfully');
      }
      
      // Refresh the list and close the modal
      fetchPricebookItems();
      closeModal();
    } catch (error) {
      console.error('Error saving pricebook item:', error);
      toast.error('Failed to save item');
    }
  };

  // Open the modal for editing
  const handleEdit = (item: PricebookItem) => {
    setFormData({
      id: item.id,
      name: item.name,
      description: item.description || '',
      price: item.price,
      cost: item.cost,
      type: item.type,
      category: item.category || '',
      modelNumber: item.modelNumber || '',
      brand: item.brand || '',
      isBookable: item.isBookable,
      isInventoried: item.isInventoried,
      isTaxable: item.isTaxable
    });
    setIsEditing(true);
    setIsModalOpen(true);
  };

  // Open modal for adding new item
  const handleAdd = () => {
    setFormData(initialFormState);
    setIsEditing(false);
    setIsModalOpen(true);
  };
  // Close the modal
  const closeModal = () => {
    setIsModalOpen(false);
    setFormData(initialFormState);
    setIsEditing(false);
    setValidationErrors({});
  };

  // Handle delete confirmation
  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;
      try {
      await pricebookAPI.delete(itemToDelete);
      toast.success('Item deleted successfully');
      fetchPricebookItems();
    } catch (error) {
      console.error('Error deleting item:', error);
      toast.error('Failed to delete item');
    } finally {
      setIsConfirmModalOpen(false);
      setItemToDelete(null);
    }
  };

  // Initiate delete process
  const handleDelete = (id: number) => {
    setItemToDelete(id);
    setIsConfirmModalOpen(true);
  };

  // Get current page items
  const getCurrentItems = () => {
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    return filteredItems.slice(indexOfFirstItem, indexOfLastItem);
  };

  // Table columns definition
  const columns = [
    { 
      header: 'ID', 
      accessor: (item: PricebookItem) => item.id 
    },
    { 
      header: 'Name', 
      accessor: (item: PricebookItem) => item.name 
    },
    { 
      header: 'Description', 
      accessor: (item: PricebookItem) => item.description || '-' 
    },
    { 
      header: 'Price', 
      accessor: (item: PricebookItem) => formatCurrency(item.price)
    },
    { 
      header: 'Cost', 
      accessor: (item: PricebookItem) => formatCurrency(item.cost)
    },
    { 
      header: 'Type', 
      accessor: (item: PricebookItem) => item.type 
    },
    { 
      header: 'Category', 
      accessor: (item: PricebookItem) => item.category || '-' 
    },
    { 
      header: 'Inventory', 
      accessor: (item: PricebookItem) => 
        item.isInventoried ? 
          item.inventory?.length > 0 ? 
            `${item.inventory.reduce((sum, invItem) => sum + invItem.quantity, 0)} units` : 
            '0 units' : 
          'N/A' 
    },
    { 
      header: 'Taxable', 
      accessor: (item: PricebookItem) => 
        item.isTaxable ? 
          <CheckIcon className="w-5 h-5 text-green-500" /> : 
          <XIcon className="w-5 h-5 text-red-500" />
    },    { 
      header: 'Actions', 
      accessor: (item: PricebookItem) => (
        <div className="flex space-x-2">
          <Tooltip content="Edit Item" position="top">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleEdit(item);
              }}
              className="text-blue-600 hover:text-blue-800 p-1 rounded-full hover:bg-blue-50 transition-colors"
              aria-label="Edit item"
            >
              <PencilIcon className="w-5 h-5" />
            </button>
          </Tooltip>
          <Tooltip content="Delete Item" position="top">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(item.id);
              }}
              className="text-red-600 hover:text-red-800 p-1 rounded-full hover:bg-red-50 transition-colors"
              aria-label="Delete item"
            >
              <TrashIcon className="w-5 h-5" />
            </button>
          </Tooltip>
        </div>
      )
    }
  ];
  return (
    <div className="p-6">
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6 border border-gray-100">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <TagIcon className="w-7 h-7 mr-2 text-blue-600" />
              Pricebook
            </h1>
            <p className="text-gray-600 mt-1">Manage your products and services pricing</p>
          </div>
          <Button 
            onClick={handleAdd}
            className="bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            <PlusIcon className="w-5 h-5 mr-2" />
            Add Item
          </Button>
        </div>

        {/* Search and filters */}
        <div className="mt-6 pt-6 border-t border-gray-100">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-grow relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <SearchIcon className="h-5 w-5 text-gray-400" />
              </div>
              <Input
                placeholder="Search by name, description, model number or brand..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10"
              />
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              <div className="hidden sm:flex items-center">
                <FilterIcon className="h-5 w-5 text-gray-400 mr-2" />
                <span className="text-sm text-gray-500 mr-2">Filter:</span>
              </div>
              
              <div className="flex flex-wrap gap-2 sm:gap-3 w-full sm:w-auto">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="form-select rounded-md border-gray-300 text-sm focus:ring-blue-500 focus:border-blue-500 shadow-sm flex-1 sm:flex-none"
                  aria-label="Filter by type"
                >
                  <option value="All">All Types</option>
                  {types.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="form-select rounded-md border-gray-300 text-sm focus:ring-blue-500 focus:border-blue-500 shadow-sm flex-1 sm:flex-none"
                  aria-label="Filter by category"
                >
                  <option value="All">All Categories</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
                
                {(typeFilter !== 'All' || categoryFilter !== 'All' || searchTerm) && (
                  <button
                    onClick={() => {
                      setTypeFilter('All');
                      setCategoryFilter('All');
                      setSearchTerm('');
                    }}
                    className="text-sm text-blue-600 hover:text-blue-800 flex items-center px-3 py-2 rounded-md hover:bg-blue-50 transition-colors border border-blue-100"
                    aria-label="Clear filters"
                  >
                    <XIcon className="h-4 w-4 mr-1" />
                    Clear Filters
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 text-blue-800">
              <TagIcon className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Items</p>
              <p className="text-xl font-semibold">{items.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-800">
              <CubeIcon className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Inventory Items</p>
              <p className="text-xl font-semibold">{items.filter(item => item.isInventoried).length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100 text-purple-800">
              <BadgeCheckIcon className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Services</p>
              <p className="text-xl font-semibold">{items.filter(item => item.type === 'Service').length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100 text-yellow-800">
              <ChartBarIcon className="h-6 w-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Product Categories</p>
              <p className="text-xl font-semibold">{categories.length}</p>
            </div>
          </div>
        </div>
      </div>      {/* Table */}
      <Card className="shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <Table
            columns={columns}
            data={getCurrentItems()}
            isLoading={isLoading}
          />
        </div>
      </Card>
      
      {/* Pagination */}
      {!isLoading && filteredItems.length > 0 && (
        <div className="mt-4 bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-sm text-gray-700 w-full sm:w-auto text-center sm:text-left">
            Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredItems.length)}</span> of <span className="font-medium">{filteredItems.length}</span> items
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto justify-center sm:justify-end">
            <select
              value={itemsPerPage}
              onChange={(e) => setItemsPerPage(Number(e.target.value) as PaginationOption)}
              className="form-select rounded-md border-gray-300 text-sm focus:ring-blue-500 focus:border-blue-500"
              aria-label="Items per page"
            >
              {paginationOptions.map(option => (
                <option key={option} value={option}>{option} per page</option>
              ))}
            </select>
            
            <div className="flex shadow-sm">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-l-md bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Previous page"
              >
                <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </button>
              
              <div className="hidden sm:flex items-center justify-center px-3 py-2 border-t border-b border-gray-300 bg-white text-sm text-gray-700">
                <span>Page {currentPage} of {Math.ceil(filteredItems.length / itemsPerPage)}</span>
              </div>
              
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredItems.length / itemsPerPage)))}
                disabled={currentPage === Math.ceil(filteredItems.length / itemsPerPage)}
                className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-r-md bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Next page"
              >
                <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
        {/* No items message */}
      {!isLoading && filteredItems.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200 shadow-sm mt-4">
          <div className="flex flex-col items-center">
            <div className="rounded-full bg-gray-100 p-4 mb-4">
              <TagIcon className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">No pricebook items found</h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
              {searchTerm || typeFilter !== 'All' || categoryFilter !== 'All' 
                ? 'No items match your current search and filter criteria. Try adjusting your filters or clear them to see all items.' 
                : 'Your pricebook is empty. Add your first item to get started with managing your products and services.'}
            </p>
            {!searchTerm && typeFilter === 'All' && categoryFilter === 'All' ? (
              <Button 
                onClick={handleAdd}
                className="bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                <PlusIcon className="w-5 h-5 mr-2" />
                Add First Item
              </Button>
            ) : (
              <button
                onClick={() => {
                  setTypeFilter('All');
                  setCategoryFilter('All');
                  setSearchTerm('');
                }}
                className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <FilterIcon className="w-5 h-5 mr-2 text-gray-400" />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      )}
      
      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                {isEditing ? (
                  <>
                    <PencilIcon className="w-6 h-6 mr-2 text-blue-600" />
                    Edit Item
                  </>
                ) : (
                  <>
                    <PlusIcon className="w-6 h-6 mr-2 text-blue-600" />
                    Add New Item
                  </>
                )}
              </h2>
              <button 
                onClick={closeModal}
                className="text-gray-500 hover:text-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-full p-1"
                aria-label="Close modal"
              >
                <XIcon className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Basic Information */}
                <div className="md:col-span-2">
                  <h3 className="text-lg font-medium mb-4 border-b pb-2 flex items-center">
                    <TagIcon className="w-5 h-5 mr-2 text-blue-600" />
                    Basic Information
                  </h3>
                </div>
                  <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name<span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full"
                    placeholder="Enter item name"
                    error={validationErrors.name}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type
                  </label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    className="form-select rounded-md border-gray-300 focus:border-blue-500 focus:ring-blue-500 w-full shadow-sm"
                  >
                    <option value="Service">Service</option>
                    <option value="Product">Product</option>
                    <option value="Part">Part</option>
                    <option value="Material">Material</option>
                  </select>
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Enter item description"
                    className="form-textarea rounded-md border-gray-300 focus:border-blue-500 focus:ring-blue-500 shadow-sm w-full"
                  />
                </div>
                
                {/* Pricing */}
                <div className="md:col-span-2">
                  <h3 className="text-lg font-medium mb-4 border-b pb-2 mt-4 flex items-center">
                    <ChartBarIcon className="w-5 h-5 mr-2 text-blue-600" />
                    Pricing
                  </h3>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price<span className="text-red-500">*</span>
                  </label>
                  <div className="relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-500 sm:text-sm">$</span>
                    </div>                    <Input
                      type="number"
                      name="price"
                      required
                      min="0"
                      step="0.01"
                      value={formData.price}
                      onChange={handleNumericInputChange}
                      className="w-full pl-7"
                      placeholder="0.00"
                      error={validationErrors.price}
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-500">The price charged to customers</p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cost
                  </label>
                  <div className="relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-500 sm:text-sm">$</span>
                    </div>                    <Input
                      type="number"
                      name="cost"
                      min="0"
                      step="0.01"
                      value={formData.cost}
                      onChange={handleNumericInputChange}
                      className="w-full pl-7"
                      placeholder="0.00"
                      error={validationErrors.cost}
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Your cost for this item</p>
                </div>
                
                {/* Properties */}
                <div className="md:col-span-2">
                  <h3 className="text-lg font-medium mb-4 border-b pb-2 mt-4 flex items-center">
                    <CubeIcon className="w-5 h-5 mr-2 text-blue-600" />
                    Properties
                  </h3>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <Input
                    type="text"
                    name="category"
                    list="category-options"
                    value={formData.category}
                    onChange={handleInputChange}
                    className="w-full"
                    placeholder="Select or type a category"
                  />
                  <datalist id="category-options">
                    {categories.map(category => (
                      <option key={category} value={category} />
                    ))}
                  </datalist>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Brand
                  </label>
                  <Input
                    type="text"
                    name="brand"
                    list="brand-options"
                    value={formData.brand}
                    onChange={handleInputChange}
                    className="w-full"
                    placeholder="Select or type a brand"
                  />
                  <datalist id="brand-options">
                    {brands.map(brand => (
                      <option key={brand} value={brand} />
                    ))}
                  </datalist>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Model Number
                  </label>
                  <Input
                    type="text"
                    name="modelNumber"
                    value={formData.modelNumber}
                    onChange={handleInputChange}
                    className="w-full"
                    placeholder="Enter model number"
                  />
                </div>
                
                {/* Checkboxes */}
                <div className="md:col-span-2 pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">                    <div className="bg-gray-50 p-4 rounded-lg flex items-start">
                      <input
                        type="checkbox"
                        id="isTaxable"
                        name="isTaxable"
                        checked={formData.isTaxable}
                        onChange={handleCheckboxChange}
                        className="h-5 w-5 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mt-0.5"
                      />
                      <div className="ml-3">
                        <label htmlFor="isTaxable" className="font-medium text-sm text-gray-900">
                          Taxable item
                          <Tooltip content="When enabled, taxes will be applied to this item during invoicing based on your tax settings">
                            <span className="ml-1 text-gray-400 cursor-help">ⓘ</span>
                          </Tooltip>
                        </label>
                        <p className="text-xs text-gray-500 mt-1">Apply tax to this item when invoicing</p>
                      </div>
                    </div>
                    
                    <div className="bg-gray-50 p-4 rounded-lg flex items-start">
                      <input
                        type="checkbox"
                        id="isInventoried"
                        name="isInventoried"
                        checked={formData.isInventoried}
                        onChange={handleCheckboxChange}
                        className="h-5 w-5 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mt-0.5"
                      />
                      <div className="ml-3">
                        <label htmlFor="isInventoried" className="font-medium text-sm text-gray-900">
                          Track inventory
                          <Tooltip content="When enabled, the system will track stock levels for this item and update them automatically when used in jobs">
                            <span className="ml-1 text-gray-400 cursor-help">ⓘ</span>
                          </Tooltip>
                        </label>
                        <p className="text-xs text-gray-500 mt-1">Keep track of stock levels for this item</p>
                      </div>
                    </div>
                    
                    <div className="bg-gray-50 p-4 rounded-lg flex items-start">
                      <input
                        type="checkbox"
                        id="isBookable"
                        name="isBookable"
                        checked={formData.isBookable}
                        onChange={handleCheckboxChange}
                        className="h-5 w-5 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mt-0.5"
                      />
                      <div className="ml-3">
                        <label htmlFor="isBookable" className="font-medium text-sm text-gray-900">
                          Bookable
                          <Tooltip content="When enabled, this item can be scheduled in the calendar for appointments">
                            <span className="ml-1 text-gray-400 cursor-help">ⓘ</span>
                          </Tooltip>
                        </label>
                        <p className="text-xs text-gray-500 mt-1">Available for appointment scheduling</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="mt-8 flex justify-end space-x-3 border-t pt-6">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={closeModal}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  variant="primary"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {isEditing ? (
                    <>
                      <CheckIcon className="w-5 h-5 mr-1" />
                      Update
                    </>
                  ) : (
                    <>
                      <PlusIcon className="w-5 h-5 mr-1" />
                      Create
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Delete Confirmation Modal */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
            <div className="text-center mb-5">
              <div className="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-red-100 mb-4">
                <ExclamationCircleIcon className="h-8 w-8 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Confirm Delete</h3>
              <p className="text-sm text-gray-500">
                Are you sure you want to delete this item? This action cannot be undone and will remove this item from your pricebook.
              </p>
            </div>
            
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-100">
              <Button
                variant="secondary"
                onClick={() => {
                  setIsConfirmModalOpen(false);
                  setItemToDelete(null);
                }}
                className="px-4 py-2"
              >
                Cancel
              </Button>
              <Button 
                variant="danger" 
                onClick={handleDeleteConfirm}
                className="px-4 py-2"
              >
                <TrashIcon className="w-5 h-5 mr-1" />
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PricebookPage;
