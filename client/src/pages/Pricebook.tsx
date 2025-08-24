import React, { useState, useEffect, useRef } from 'react';
import { Button, Card, Table, Input, Tooltip } from '../components';
import { pricebookAPI, api } from '../utils/apiConfig';
import { toastService as toast } from '../utils/toast';
import { formatCurrency } from '../utils/formatters';
import { 
  PlusIcon, FilterIcon, CheckIcon, XIcon, PencilIcon, TrashIcon, 
  CubeIcon, TagIcon, ChartBarIcon, ExclamationCircleIcon, 
  BadgeCheckIcon, ArrowsExpandIcon, SearchIcon, ViewGridIcon,
  ViewListIcon, SortAscendingIcon, SortDescendingIcon, DuplicateIcon,
  EyeIcon, ClockIcon, SparklesIcon, ArchiveIcon, AdjustmentsIcon,
  DotsVerticalIcon, CollectionIcon, TrendingUpIcon, ShoppingCartIcon,
  CashIcon, LightningBoltIcon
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
  const [propertyFilter, setPropertyFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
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
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [isAdvancedFiltersOpen, setIsAdvancedFiltersOpen] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkAction, setBulkAction] = useState('');

  // Fetch pricebook items on component mount
  useEffect(() => {
    fetchPricebookItems();
    fetchMetadata();
  }, []);  // Filter pricebook items when filters change
  useEffect(() => {
    applyFilters();
  }, [items, searchTerm, typeFilter, categoryFilter, propertyFilter, statusFilter, sortBy, sortOrder, showFavorites, priceRange]);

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

    // Apply property filter
    if (propertyFilter !== 'All') {
      switch (propertyFilter) {
        case 'Taxable':
          result = result.filter(item => item.isTaxable);
          break;
        case 'Inventoried':
          result = result.filter(item => item.isInventoried);
          break;
        case 'Bookable':
          result = result.filter(item => item.isBookable);
          break;
        case 'Non-Taxable':
          result = result.filter(item => !item.isTaxable);
          break;
      }
    }

    // Apply status filter
    if (statusFilter !== 'All') {
      switch (statusFilter) {
        case 'Active':
          result = result.filter(item => item.isActive);
          break;
        case 'Inactive':
          result = result.filter(item => !item.isActive);
          break;
        case 'Low Stock':
          result = result.filter(item => 
            item.isInventoried && 
            item.inventory?.reduce((sum, inv) => sum + inv.quantity, 0) < 10
          );
          break;
      }
    }

    // Apply favorites filter
    if (showFavorites) {
      result = result.filter(item => favorites.includes(item.id));
    }

    // Apply price range filter
    if (priceRange.min || priceRange.max) {
      const min = parseFloat(priceRange.min) || 0;
      const max = parseFloat(priceRange.max) || Infinity;
      result = result.filter(item => item.price >= min && item.price <= max);
    }

    // Apply sorting
    result.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'price':
          aValue = a.price;
          bValue = b.price;
          break;
        case 'cost':
          aValue = a.cost;
          bValue = b.cost;
          break;
        case 'type':
          aValue = a.type;
          bValue = b.type;
          break;
        case 'category':
          aValue = a.category || '';
          bValue = b.category || '';
          break;
        case 'updated':
          aValue = new Date(a.updatedAt).getTime();
          bValue = new Date(b.updatedAt).getTime();
          break;
        default:
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });
    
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

  // Utility functions for enhanced UX
  const toggleFavorite = (itemId: number) => {
    setFavorites(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const duplicateItem = async (item: PricebookItem) => {
    const duplicatedData = {
      ...item,
      name: `${item.name} (Copy)`,
      id: undefined
    };
    setFormData(duplicatedData as FormData);
    setIsEditing(false);
    setIsModalOpen(true);
  };

  const toggleItemSelection = (itemId: number) => {
    setSelectedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const selectAllItems = () => {
    const currentItemIds = getCurrentItems().map(item => item.id);
    if (selectedItems.length === currentItemIds.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(currentItemIds);
    }
  };
  const handleBulkAction = async () => {
    if (!bulkAction || selectedItems.length === 0) return;

    try {
      let results: PromiseSettledResult<any>[] = [];
      
      switch (bulkAction) {
        case 'delete':
          results = await Promise.allSettled(selectedItems.map(id => pricebookAPI.delete(id)));
          break;
        case 'activate':
          results = await Promise.allSettled(selectedItems.map(id => 
            pricebookAPI.update(id, { isActive: true })
          ));
          break;
        case 'deactivate':
          results = await Promise.allSettled(selectedItems.map(id => 
            pricebookAPI.update(id, { isActive: false })
          ));
          break;
      }
      
      const successCount = results.filter(result => result.status === 'fulfilled').length;
      const failureCount = results.filter(result => result.status === 'rejected').length;
      
      if (failureCount > 0) {
        toast.error(`${failureCount} items failed to ${bulkAction}. ${successCount} items succeeded.`);
        console.error('Failed bulk operations:', results.filter(result => result.status === 'rejected'));
      } else {
        const actionPastTense = bulkAction === 'activate' ? 'activated' : 
                                bulkAction === 'deactivate' ? 'deactivated' : 'deleted';
        toast.success(`${successCount} items ${actionPastTense} successfully`);
      }
      
      fetchPricebookItems();
      setSelectedItems([]);
      setIsBulkModalOpen(false);
      setBulkAction('');
    } catch (error) {
      console.error('Error performing bulk action:', error);
      toast.error('Failed to perform bulk action');
    }
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setTypeFilter('All');
    setCategoryFilter('All');
    setPropertyFilter('All');
    setStatusFilter('All');
    setShowFavorites(false);
    setPriceRange({ min: '', max: '' });
    setSortBy('name');
    setSortOrder('asc');
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };
  // Table columns definition
  const columns = [
    {
      header: (
        <input
          type="checkbox"
          checked={selectedItems.length === getCurrentItems().length && getCurrentItems().length > 0}
          onChange={selectAllItems}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
        />
      ),
      accessor: (item: PricebookItem) => (
        <input
          type="checkbox"
          checked={selectedItems.includes(item.id)}
          onChange={() => toggleItemSelection(item.id)}
          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
        />
      )
    },
    { 
      header: (
        <button
          onClick={() => handleSort('name')}
          className="flex items-center space-x-1 text-left font-medium text-gray-900 hover:text-blue-600"
        >
          <span>Name</span>
          {sortBy === 'name' && (
            sortOrder === 'asc' ? 
              <SortAscendingIcon className="h-4 w-4" /> : 
              <SortDescendingIcon className="h-4 w-4" />
          )}
        </button>
      ), 
      accessor: (item: PricebookItem) => (
        <div className="flex items-center space-x-3">
          <button
            onClick={() => toggleFavorite(item.id)}
            className={`${favorites.includes(item.id) ? 'text-yellow-500' : 'text-gray-400'} hover:text-yellow-500 transition-colors`}
          >
            ★
          </button>
          <div>
            <div className="font-medium text-gray-900">{item.name}</div>
            {item.modelNumber && (
              <div className="text-xs text-gray-500">Model: {item.modelNumber}</div>
            )}
          </div>
        </div>
      )
    },
    { 
      header: 'Description', 
      accessor: (item: PricebookItem) => (
        <div className="max-w-xs">
          <div className="text-sm text-gray-900 truncate">
            {item.description || '-'}
          </div>
          {item.brand && (
            <div className="text-xs text-blue-600 font-medium">{item.brand}</div>
          )}
        </div>
      )
    },
    { 
      header: (
        <button
          onClick={() => handleSort('price')}
          className="flex items-center space-x-1 text-left font-medium text-gray-900 hover:text-blue-600"
        >
          <span>Price</span>
          {sortBy === 'price' && (
            sortOrder === 'asc' ? 
              <SortAscendingIcon className="h-4 w-4" /> : 
              <SortDescendingIcon className="h-4 w-4" />
          )}
        </button>
      ),
      accessor: (item: PricebookItem) => (
        <div className="text-right">
          <div className="font-semibold text-green-600">{formatCurrency(item.price)}</div>
          <div className="text-xs text-gray-500">
            Margin: {item.price > 0 ? Math.round(((item.price - item.cost) / item.price) * 100) : 0}%
          </div>
        </div>
      )
    },
    { 
      header: (
        <button
          onClick={() => handleSort('type')}
          className="flex items-center space-x-1 text-left font-medium text-gray-900 hover:text-blue-600"
        >
          <span>Type</span>
          {sortBy === 'type' && (
            sortOrder === 'asc' ? 
              <SortAscendingIcon className="h-4 w-4" /> : 
              <SortDescendingIcon className="h-4 w-4" />
          )}
        </button>
      ), 
      accessor: (item: PricebookItem) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          item.type === 'Service' ? 'bg-blue-100 text-blue-800' :
          item.type === 'Product' ? 'bg-green-100 text-green-800' :
          item.type === 'Part' ? 'bg-yellow-100 text-yellow-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {item.type}
        </span>
      )
    },
    { 
      header: 'Category', 
      accessor: (item: PricebookItem) => item.category || (
        <span className="text-gray-400 italic">Uncategorized</span>
      )
    },
    { 
      header: 'Status', 
      accessor: (item: PricebookItem) => (
        <div className="flex flex-col space-y-1">
          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
            item.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}>
            {item.isActive ? 'Active' : 'Inactive'}
          </span>
          <div className="flex space-x-1">
            {item.isTaxable && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs bg-blue-100 text-blue-800">
                Tax
              </span>
            )}
            {item.isInventoried && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs bg-purple-100 text-purple-800">
                Inv
              </span>
            )}
            {item.isBookable && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs bg-orange-100 text-orange-800">
                Book
              </span>
            )}
          </div>
        </div>
      )
    },
    { 
      header: 'Inventory', 
      accessor: (item: PricebookItem) => {
        if (!item.isInventoried) return <span className="text-gray-400">N/A</span>;
        
        const totalStock = item.inventory?.reduce((sum, invItem) => sum + invItem.quantity, 0) || 0;
        const isLowStock = totalStock < 10;
        
        return (
          <div className="text-right">
            <span className={`font-medium ${isLowStock ? 'text-red-600' : 'text-gray-900'}`}>
              {totalStock} units
            </span>
            {isLowStock && totalStock > 0 && (
              <div className="text-xs text-red-500">Low Stock</div>
            )}
            {totalStock === 0 && (
              <div className="text-xs text-red-600 font-medium">Out of Stock</div>
            )}
          </div>
        );
      }
    },    { 
      header: 'Actions', 
      accessor: (item: PricebookItem) => (
        <div className="flex items-center justify-end space-x-1">
          <Tooltip content="View Details" position="top">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                // Could open a detailed view modal
                console.log('View details for:', item.name);
              }}
              className="text-gray-400 hover:text-blue-600 p-1.5 rounded-full hover:bg-blue-50 transition-colors"
            >
              <EyeIcon className="w-4 h-4" />
            </button>
          </Tooltip>
          <Tooltip content="Duplicate Item" position="top">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                duplicateItem(item);
              }}
              className="text-gray-400 hover:text-green-600 p-1.5 rounded-full hover:bg-green-50 transition-colors"
            >
              <DuplicateIcon className="w-4 h-4" />
            </button>
          </Tooltip>
          <Tooltip content="Edit Item" position="top">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleEdit(item);
              }}
              className="text-gray-400 hover:text-blue-600 p-1.5 rounded-full hover:bg-blue-50 transition-colors"
            >
              <PencilIcon className="w-4 h-4" />
            </button>
          </Tooltip>
          <Tooltip content="Delete Item" position="top">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(item.id);
              }}
              className="text-gray-400 hover:text-red-600 p-1.5 rounded-full hover:bg-red-50 transition-colors"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      )
    }
  ];  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
      {/* Enhanced Header with Gradient */}
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 rounded-2xl shadow-xl p-8 mb-8 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-black bg-opacity-10"></div>
        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-6">
            <div className="flex-1">
              <div className="flex items-center mb-3">
                <div className="p-3 bg-white bg-opacity-20 rounded-xl mr-4">
                  <TagIcon className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold mb-1">Pricebook Management</h1>
                  <p className="text-blue-100 text-lg">Manage your products and services with advanced tools</p>
                </div>
              </div>
              
              {/* Quick Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="bg-white bg-opacity-10 rounded-lg p-3 backdrop-blur-sm">
                  <div className="text-2xl font-bold">{items.length}</div>
                  <div className="text-blue-100 text-sm">Total Items</div>
                </div>
                <div className="bg-white bg-opacity-10 rounded-lg p-3 backdrop-blur-sm">
                  <div className="text-2xl font-bold">{filteredItems.length}</div>
                  <div className="text-blue-100 text-sm">Filtered</div>
                </div>
                <div className="bg-white bg-opacity-10 rounded-lg p-3 backdrop-blur-sm">
                  <div className="text-2xl font-bold">{categories.length}</div>
                  <div className="text-blue-100 text-sm">Categories</div>
                </div>
                <div className="bg-white bg-opacity-10 rounded-lg p-3 backdrop-blur-sm">
                  <div className="text-2xl font-bold">{selectedItems.length}</div>
                  <div className="text-blue-100 text-sm">Selected</div>
                </div>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button 
                onClick={() => setViewMode(viewMode === 'table' ? 'grid' : 'table')}
                className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white border-white border backdrop-blur-sm transition-all"
              >
                {viewMode === 'table' ? (
                  <>
                    <ViewGridIcon className="w-5 h-5 mr-2" />
                    Grid View
                  </>
                ) : (
                  <>
                    <ViewListIcon className="w-5 h-5 mr-2" />
                    Table View
                  </>
                )}
              </Button>
              <Button 
                onClick={handleAdd}
                className="bg-white text-blue-700 hover:bg-blue-50 shadow-lg font-semibold px-6 py-3 transition-all"
              >
                <PlusIcon className="w-5 h-5 mr-2" />
                Add Item
              </Button>
            </div>
          </div>
        </div>
        
        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-white bg-opacity-5 rounded-full -mr-16 -mt-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white bg-opacity-5 rounded-full -ml-12 -mb-12"></div>
      </div>

      {/* Enhanced Search and Filters */}
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-8">
        {/* Primary Search Bar */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <SearchIcon className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search by name, description, model, or brand..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute inset-y-0 right-0 pr-4 flex items-center"
              >
                <XIcon className="h-5 w-5 text-gray-400 hover:text-gray-600" />
              </button>
            )}
          </div>
          
          <div className="flex gap-3">
            <Button
              onClick={() => setIsAdvancedFiltersOpen(!isAdvancedFiltersOpen)}
              variant={isAdvancedFiltersOpen ? 'primary' : 'secondary'}
              className="px-4 py-3 whitespace-nowrap"
            >
              <AdjustmentsIcon className="w-5 h-5 mr-2" />
              Filters
              {(typeFilter !== 'All' || categoryFilter !== 'All' || propertyFilter !== 'All' || statusFilter !== 'All' || showFavorites || priceRange.min || priceRange.max) && (
                <span className="ml-2 bg-blue-600 text-white text-xs rounded-full px-2 py-1">
                  {[typeFilter !== 'All', categoryFilter !== 'All', propertyFilter !== 'All', statusFilter !== 'All', showFavorites, priceRange.min || priceRange.max].filter(Boolean).length}
                </span>
              )}
            </Button>
            
            <Button
              onClick={() => setShowFavorites(!showFavorites)}
              variant={showFavorites ? 'primary' : 'secondary'}
              className="px-4 py-3"
            >
              ★ Favorites
            </Button>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        {isAdvancedFiltersOpen && (
          <div className="border-t border-gray-100 pt-6 mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="All">All Types</option>
                  {types.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="All">All Categories</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Properties</label>
                <select
                  value={propertyFilter}
                  onChange={(e) => setPropertyFilter(e.target.value)}
                  className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="All">All Properties</option>
                  <option value="Taxable">Taxable</option>
                  <option value="Non-Taxable">Non-Taxable</option>
                  <option value="Inventoried">Inventoried</option>
                  <option value="Bookable">Bookable</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="All">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Low Stock">Low Stock</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Min Price</label>
                <input
                  type="number"
                  placeholder="$0"
                  value={priceRange.min}
                  onChange={(e) => setPriceRange(prev => ({ ...prev, min: e.target.value }))}
                  className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Max Price</label>
                <input
                  type="number"
                  placeholder="No limit"
                  value={priceRange.max}
                  onChange={(e) => setPriceRange(prev => ({ ...prev, max: e.target.value }))}
                  className="w-full rounded-lg border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            
            <div className="flex justify-between items-center mt-6 pt-4 border-t border-gray-100">
              <div className="text-sm text-gray-600">
                Showing {filteredItems.length} of {items.length} items
              </div>
              <Button
                onClick={clearAllFilters}
                variant="secondary"
                className="text-sm"
              >
                <XIcon className="w-4 h-4 mr-1" />
                Clear All Filters
              </Button>
            </div>
          </div>
        )}
      </div>
      
      {/* Bulk Actions Bar */}
      {selectedItems.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="text-blue-800 font-medium">
              {selectedItems.length} item(s) selected
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={() => {
                  setBulkAction('delete');
                  setIsBulkModalOpen(true);
                }}
                variant="danger"
                size="sm"
              >
                <TrashIcon className="w-4 h-4 mr-1" />
                Delete
              </Button>
              <Button
                onClick={() => {
                  setBulkAction('activate');
                  setIsBulkModalOpen(true);
                }}
                variant="secondary"
                size="sm"
              >
                <CheckIcon className="w-4 h-4 mr-1" />
                Activate
              </Button>
              <Button
                onClick={() => {
                  setBulkAction('deactivate');
                  setIsBulkModalOpen(true);
                }}
                variant="secondary"
                size="sm"
              >
                <ArchiveIcon className="w-4 h-4 mr-1" />
                Deactivate
              </Button>
            </div>
          </div>
          <Button
            onClick={() => setSelectedItems([])}
            variant="secondary"
            size="sm"
          >
            Clear Selection
          </Button>
        </div>
      )}      
      {/* Enhanced Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl shadow-md border border-blue-200 p-6 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-600 mb-1">Total Items</p>
              <p className="text-3xl font-bold text-blue-900">{items.length}</p>
              <p className="text-xs text-blue-500 mt-1">
                {items.filter(item => item.isActive).length} active
              </p>
            </div>
            <div className="p-3 bg-blue-500 rounded-xl shadow-lg">
              <TagIcon className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl shadow-md border border-green-200 p-6 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-600 mb-1">Inventory Items</p>
              <p className="text-3xl font-bold text-green-900">{items.filter(item => item.isInventoried).length}</p>
              <p className="text-xs text-green-500 mt-1">
                {items.filter(item => item.isInventoried && item.inventory?.reduce((sum, inv) => sum + inv.quantity, 0) === 0).length} out of stock
              </p>
            </div>
            <div className="p-3 bg-green-500 rounded-xl shadow-lg">
              <CubeIcon className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl shadow-md border border-purple-200 p-6 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-600 mb-1">Avg. Price</p>
              <p className="text-3xl font-bold text-purple-900">
                {formatCurrency(items.length > 0 ? items.reduce((sum, item) => sum + item.price, 0) / items.length : 0)}
              </p>
              <p className="text-xs text-purple-500 mt-1">
                Highest: {formatCurrency(Math.max(...items.map(item => item.price), 0))}
              </p>
            </div>
            <div className="p-3 bg-purple-500 rounded-xl shadow-lg">
              <TrendingUpIcon className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-2xl shadow-md border border-yellow-200 p-6 hover:shadow-lg transition-all">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-yellow-600 mb-1">Categories</p>
              <p className="text-3xl font-bold text-yellow-900">{categories.length}</p>
              <p className="text-xs text-yellow-500 mt-1">
                {favorites.length} favorites
              </p>
            </div>
            <div className="p-3 bg-yellow-500 rounded-xl shadow-lg">
              <CollectionIcon className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === 'table' ? (
        <Card className="shadow-xl border-0 rounded-2xl overflow-hidden bg-white">
          {/* Table Header */}
          <div className="bg-gray-50 border-b border-gray-200 px-6 py-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Items List</h3>
              <div className="flex items-center space-x-3">
                <div className="text-sm text-gray-500">
                  Sort by:
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="name">Name</option>
                  <option value="price">Price</option>
                  <option value="type">Type</option>
                  <option value="updated">Last Updated</option>
                </select>
                <button
                  onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                >
                  {sortOrder === 'asc' ? 
                    <SortAscendingIcon className="h-5 w-5" /> : 
                    <SortDescendingIcon className="h-5 w-5" />
                  }
                </button>
              </div>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <Table
              columns={columns}
              data={getCurrentItems()}
              isLoading={isLoading}
              showEmptyMessage={false} // Disable the default empty message
            />
          </div>
        </Card>
      ) : (
        /* Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {getCurrentItems().map(item => (
            <div
              key={item.id}
              className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl transition-all group"
            >
              {/* Card Header */}
              <div className="p-6 pb-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(item.id)}
                      onChange={() => toggleItemSelection(item.id)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <button
                      onClick={() => toggleFavorite(item.id)}
                      className={`text-lg ${favorites.includes(item.id) ? 'text-yellow-500' : 'text-gray-300'} hover:text-yellow-500 transition-colors`}
                    >
                      ★
                    </button>
                  </div>
                  <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => duplicateItem(item)}
                      className="p-1.5 text-gray-400 hover:text-green-600 rounded-lg hover:bg-green-50"
                    >
                      <DuplicateIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleEdit(item)}
                      className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50"
                    >
                      <PencilIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                
                <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                  {item.name}
                </h3>
                
                {item.description && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {item.description}
                  </p>
                )}
                
                {/* Type Badge */}
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mb-4 ${
                  item.type === 'Service' ? 'bg-blue-100 text-blue-800' :
                  item.type === 'Product' ? 'bg-green-100 text-green-800' :
                  item.type === 'Part' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {item.type}
                </span>
              </div>
              
              {/* Card Body */}
              <div className="px-6 pb-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-2xl font-bold text-green-600">
                      {formatCurrency(item.price)}
                    </div>
                    <div className="text-xs text-gray-500">
                      Cost: {formatCurrency(item.cost)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-gray-900">
                      {item.price > 0 ? Math.round(((item.price - item.cost) / item.price) * 100) : 0}%
                    </div>
                    <div className="text-xs text-gray-500">Margin</div>
                  </div>
                </div>
                
                {/* Properties */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {item.isTaxable && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                      Taxable
                    </span>
                  )}
                  {item.isInventoried && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800">
                      Inventory
                    </span>
                  )}
                  {item.isBookable && (
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-orange-100 text-orange-800">
                      Bookable
                    </span>
                  )}
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
                    item.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {item.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                
                {/* Additional Info */}
                <div className="space-y-1 text-xs text-gray-500">
                  {item.category && (
                    <div>Category: <span className="font-medium">{item.category}</span></div>
                  )}
                  {item.brand && (
                    <div>Brand: <span className="font-medium">{item.brand}</span></div>
                  )}
                  {item.modelNumber && (
                    <div>Model: <span className="font-medium">{item.modelNumber}</span></div>
                  )}
                  {item.isInventoried && (
                    <div>
                      Stock: <span className={`font-medium ${
                        (item.inventory?.reduce((sum, inv) => sum + inv.quantity, 0) || 0) < 10 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {item.inventory?.reduce((sum, inv) => sum + inv.quantity, 0) || 0} units
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}      
      {/* Enhanced Pagination */}
      {!isLoading && filteredItems.length > 0 && (
        <div className="mt-8 bg-white p-6 rounded-2xl shadow-lg border border-gray-100">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm text-gray-700 w-full sm:w-auto text-center sm:text-left">
              Showing <span className="font-semibold text-blue-600">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
              <span className="font-semibold text-blue-600">{Math.min(currentPage * itemsPerPage, filteredItems.length)}</span> of{' '}
              <span className="font-semibold text-blue-600">{filteredItems.length}</span> items
            </div>
            
            <div className="flex items-center gap-4 w-full sm:w-auto justify-center sm:justify-end">
              <div className="flex items-center space-x-2">
                <label className="text-sm text-gray-600">Items per page:</label>
                <select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value) as PaginationOption)}
                  className="text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                >
                  {paginationOptions.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              
              <div className="flex items-center bg-gray-50 rounded-lg p-1">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Previous
                </button>
                
                <div className="flex items-center px-4 py-2 text-sm text-gray-700">
                  Page <span className="font-semibold mx-1">{currentPage}</span> of{' '}
                  <span className="font-semibold ml-1">{Math.ceil(filteredItems.length / itemsPerPage)}</span>
                </div>
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, Math.ceil(filteredItems.length / itemsPerPage)))}
                  disabled={currentPage === Math.ceil(filteredItems.length / itemsPerPage)}
                  className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  Next
                  <svg className="h-4 w-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced No items message */}
      {!isLoading && filteredItems.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-lg">
          <div className="flex flex-col items-center">
            <div className="rounded-full bg-gradient-to-br from-blue-100 to-blue-200 p-8 mb-6">
              <TagIcon className="h-16 w-16 text-blue-600" />
            </div>
            <h3 className="text-2xl font-semibold text-gray-900 mb-3">No pricebook items found</h3>
            <p className="text-gray-600 max-w-md mx-auto mb-8 text-lg">
              {searchTerm || typeFilter !== 'All' || categoryFilter !== 'All' || propertyFilter !== 'All' || statusFilter !== 'All' || showFavorites || priceRange.min || priceRange.max
                ? 'No items match your current search and filter criteria. Try adjusting your filters or clear them to see all items.' 
                : 'Your pricebook is empty. Add your first item to get started with managing your products and services.'}
            </p>
            {!searchTerm && typeFilter === 'All' && categoryFilter === 'All' && propertyFilter === 'All' && statusFilter === 'All' && !showFavorites && !priceRange.min && !priceRange.max ? (
              <Button 
                onClick={handleAdd}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg font-semibold shadow-lg"
              >
                <PlusIcon className="w-6 h-6 mr-3" />
                Add Your First Item
              </Button>
            ) : (
              <Button
                onClick={clearAllFilters}
                variant="secondary"
                className="px-8 py-3 text-lg font-semibold shadow-lg"
              >
                <FilterIcon className="w-6 h-6 mr-3" />
                Clear All Filters
              </Button>
            )}
          </div>
        </div>
      )}
      
      {/* Bulk Action Confirmation Modal */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
            <div className="text-center mb-6">
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-yellow-100 mb-4">
                <ExclamationCircleIcon className="h-10 w-10 text-yellow-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Confirm Bulk Action</h3>
              <p className="text-gray-600">
                Are you sure you want to {bulkAction} {selectedItems.length} selected item(s)?
                {bulkAction === 'delete' && ' This action cannot be undone.'}
              </p>
            </div>
            
            <div className="flex justify-end space-x-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setIsBulkModalOpen(false);
                  setBulkAction('');
                }}
              >
                Cancel
              </Button>
              <Button 
                variant={bulkAction === 'delete' ? 'danger' : 'primary'}
                onClick={handleBulkAction}
              >
                Confirm {bulkAction === 'delete' ? 'Delete' : bulkAction === 'activate' ? 'Activate' : 'Deactivate'}
              </Button>
            </div>
          </div>
        </div>
      )}      
      {/* Enhanced Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[95vh] overflow-hidden shadow-2xl transform transition-all">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-8">
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <div className="p-3 bg-white bg-opacity-20 rounded-xl mr-4">
                    {isEditing ? (
                      <PencilIcon className="w-8 h-8 text-white" />
                    ) : (
                      <PlusIcon className="w-8 h-8 text-white" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">
                      {isEditing ? 'Edit Item' : 'Add New Item'}
                    </h2>
                    <p className="text-blue-100 mt-1">
                      {isEditing ? 'Update your pricebook item details' : 'Create a new product or service'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={closeModal}
                  className="text-white hover:bg-white hover:bg-opacity-20 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-blue-600 rounded-xl p-2"
                >
                  <XIcon className="w-8 h-8" />
                </button>
              </div>
            </div>
            
            {/* Modal Body */}
            <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
              <form onSubmit={handleSubmit} className="p-8">
                <div className="space-y-8">
                  {/* Basic Information Section */}
                  <div className="bg-gray-50 rounded-2xl p-6">
                    <h3 className="text-xl font-semibold mb-6 flex items-center text-gray-900">
                      <div className="p-2 bg-blue-100 rounded-lg mr-3">
                        <TagIcon className="w-6 h-6 text-blue-600" />
                      </div>
                      Basic Information
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Item Name<span className="text-red-500 ml-1">*</span>
                        </label>
                        <Input
                          type="text"
                          name="name"
                          required
                          value={formData.name}
                          onChange={handleInputChange}
                          className="w-full h-12 text-lg font-medium"
                          placeholder="Enter a descriptive name for your item"
                          error={validationErrors.name}
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Type
                        </label>
                        <select
                          name="type"
                          value={formData.type}
                          onChange={handleInputChange}
                          className="w-full h-12 rounded-xl border-gray-300 focus:border-blue-500 focus:ring-blue-500 shadow-sm text-lg"
                        >
                          <option value="Service">Service</option>
                          <option value="Product">Product</option>
                          <option value="Part">Part</option>
                          <option value="Material">Material</option>
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Category
                        </label>
                        <Input
                          type="text"
                          name="category"
                          list="category-options"
                          value={formData.category}
                          onChange={handleInputChange}
                          className="w-full h-12 text-lg"
                          placeholder="Select or create a category"
                        />
                        <datalist id="category-options">
                          {categories.map(category => (
                            <option key={category} value={category} />
                          ))}
                        </datalist>
                      </div>
                      
                      <div className="md:col-span-2">
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Description
                        </label>
                        <textarea
                          name="description"
                          value={formData.description}
                          onChange={handleInputChange}
                          rows={4}
                          placeholder="Provide a detailed description of your item..."
                          className="w-full rounded-xl border-gray-300 focus:border-blue-500 focus:ring-blue-500 shadow-sm text-lg resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pricing Section */}
                  <div className="bg-green-50 rounded-2xl p-6">
                    <h3 className="text-xl font-semibold mb-6 flex items-center text-gray-900">
                      <div className="p-2 bg-green-100 rounded-lg mr-3">
                        <CashIcon className="w-6 h-6 text-green-600" />
                      </div>
                      Pricing & Costs
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Selling Price<span className="text-red-500 ml-1">*</span>
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <span className="text-gray-500 text-xl font-medium">$</span>
                          </div>
                          <Input
                            type="number"
                            name="price"
                            required
                            min="0"
                            step="0.01"
                            value={formData.price}
                            onChange={handleNumericInputChange}
                            className="w-full h-14 pl-12 text-xl font-semibold text-green-600"
                            placeholder="0.00"
                            error={validationErrors.price}
                          />
                        </div>
                        <p className="mt-2 text-sm text-gray-600">The price you charge customers</p>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Your Cost
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <span className="text-gray-500 text-xl font-medium">$</span>
                          </div>
                          <Input
                            type="number"
                            name="cost"
                            min="0"
                            step="0.01"
                            value={formData.cost}
                            onChange={handleNumericInputChange}
                            className="w-full h-14 pl-12 text-xl font-semibold text-red-600"
                            placeholder="0.00"
                            error={validationErrors.cost}
                          />
                        </div>
                        <p className="mt-2 text-sm text-gray-600">Your cost for this item</p>
                      </div>
                      
                      {/* Profit Margin Display */}
                      {formData.price > 0 && (
                        <div className="md:col-span-2 bg-white rounded-xl p-4 border border-green-200">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="text-sm text-gray-600">Profit Margin</div>
                              <div className="text-2xl font-bold text-green-600">
                                {Math.round(((formData.price - formData.cost) / formData.price) * 100)}%
                              </div>
                            </div>
                            <div>
                              <div className="text-sm text-gray-600">Profit Amount</div>
                              <div className="text-2xl font-bold text-green-600">
                                {formatCurrency(formData.price - formData.cost)}
                              </div>
                            </div>
                            <div className="p-3 bg-green-100 rounded-xl">
                              <TrendingUpIcon className="w-8 h-8 text-green-600" />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Additional Details Section */}
                  <div className="bg-purple-50 rounded-2xl p-6">
                    <h3 className="text-xl font-semibold mb-6 flex items-center text-gray-900">
                      <div className="p-2 bg-purple-100 rounded-lg mr-3">
                        <CubeIcon className="w-6 h-6 text-purple-600" />
                      </div>
                      Additional Details
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Brand
                        </label>
                        <Input
                          type="text"
                          name="brand"
                          list="brand-options"
                          value={formData.brand}
                          onChange={handleInputChange}
                          className="w-full h-12 text-lg"
                          placeholder="Select or enter brand name"
                        />
                        <datalist id="brand-options">
                          {brands.map(brand => (
                            <option key={brand} value={brand} />
                          ))}
                        </datalist>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                          Model Number
                        </label>
                        <Input
                          type="text"
                          name="modelNumber"
                          value={formData.modelNumber}
                          onChange={handleInputChange}
                          className="w-full h-12 text-lg"
                          placeholder="Enter model or part number"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Item Properties Section */}
                  <div className="bg-blue-50 rounded-2xl p-6">
                    <h3 className="text-xl font-semibold mb-6 flex items-center text-gray-900">
                      <div className="p-2 bg-blue-100 rounded-lg mr-3">
                        <AdjustmentsIcon className="w-6 h-6 text-blue-600" />
                      </div>
                      Item Properties
                    </h3>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="bg-white p-6 rounded-xl border-2 border-blue-100 hover:border-blue-300 transition-colors">
                        <div className="flex items-center mb-4">
                          <input
                            type="checkbox"
                            id="isTaxable"
                            name="isTaxable"
                            checked={formData.isTaxable}
                            onChange={handleCheckboxChange}
                            className="h-6 w-6 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <label htmlFor="isTaxable" className="ml-3 text-lg font-semibold text-gray-900">
                            Taxable Item
                          </label>
                        </div>
                        <p className="text-sm text-gray-600">Apply tax to this item when creating invoices</p>
                      </div>
                      
                      <div className="bg-white p-6 rounded-xl border-2 border-purple-100 hover:border-purple-300 transition-colors">
                        <div className="flex items-center mb-4">
                          <input
                            type="checkbox"
                            id="isInventoried"
                            name="isInventoried"
                            checked={formData.isInventoried}
                            onChange={handleCheckboxChange}
                            className="h-6 w-6 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                          />
                          <label htmlFor="isInventoried" className="ml-3 text-lg font-semibold text-gray-900">
                            Track Inventory
                          </label>
                        </div>
                        <p className="text-sm text-gray-600">Monitor stock levels and get low stock alerts</p>
                      </div>
                      
                      <div className="bg-white p-6 rounded-xl border-2 border-orange-100 hover:border-orange-300 transition-colors">
                        <div className="flex items-center mb-4">
                          <input
                            type="checkbox"
                            id="isBookable"
                            name="isBookable"
                            checked={formData.isBookable}
                            onChange={handleCheckboxChange}
                            className="h-6 w-6 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                          />
                          <label htmlFor="isBookable" className="ml-3 text-lg font-semibold text-gray-900">
                            Bookable Service
                          </label>
                        </div>
                        <p className="text-sm text-gray-600">Available for appointment scheduling</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Modal Footer */}
                <div className="mt-10 flex justify-end space-x-4 pt-8 border-t border-gray-200">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={closeModal}
                    className="px-8 py-3 text-lg font-semibold"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    variant="primary"
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-8 py-3 text-lg font-semibold shadow-xl"
                  >
                    {isEditing ? (
                      <>
                        <CheckIcon className="w-6 h-6 mr-2" />
                        Update Item
                      </>
                    ) : (
                      <>
                        <PlusIcon className="w-6 h-6 mr-2" />
                        Create Item
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}      
      {/* Enhanced Delete Confirmation Modal */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl transform transition-all">
            <div className="text-center mb-8">
              <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-gradient-to-br from-red-100 to-red-200 mb-6">
                <ExclamationCircleIcon className="h-12 w-12 text-red-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Confirm Deletion</h3>
              <p className="text-gray-600 text-lg leading-relaxed">
                Are you sure you want to delete this item? This action cannot be undone and will permanently remove this item from your pricebook.
              </p>
            </div>
            
            <div className="flex justify-end space-x-4">
              <Button
                variant="secondary"
                onClick={() => {
                  setIsConfirmModalOpen(false);
                  setItemToDelete(null);
                }}
                className="px-6 py-3 text-lg font-semibold"
              >
                Cancel
              </Button>
              <Button 
                variant="danger" 
                onClick={handleDeleteConfirm}
                className="px-6 py-3 text-lg font-semibold bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 shadow-xl"
              >
                <TrashIcon className="w-6 h-6 mr-2" />
                Delete Item
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PricebookPage;
