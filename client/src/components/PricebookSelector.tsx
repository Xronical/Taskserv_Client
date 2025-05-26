import React, { useState, useEffect, useRef } from 'react';
import { pricebookAPI } from '../utils/apiConfig';
import { formatCurrency } from '../utils/formatters';
import { 
  SearchIcon, XIcon, CheckIcon, FilterIcon, 
  TagIcon, CubeIcon, BadgeCheckIcon
} from '@heroicons/react/outline';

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
}

interface PricebookSelectorProps {
  onItemSelect: (item: PricebookItem) => void;
  onClose: () => void;
  isOpen: boolean;
  title?: string;
  excludeIds?: number[];
  allowMultiSelect?: boolean;
  preSelectedIds?: number[];
  onMultipleItemsSelect?: (items: PricebookItem[]) => void;
  filterByType?: string;
  showTaxableOnly?: boolean;
  defaultTaxRate?: number;
}

const PricebookSelector: React.FC<PricebookSelectorProps> = ({
  onItemSelect,
  onClose,
  isOpen,
  title = 'Select Item',
  excludeIds = [],
  allowMultiSelect = false,
  preSelectedIds = [],
  onMultipleItemsSelect,
  filterByType,
  showTaxableOnly = false,
  defaultTaxRate
}) => {
  const [items, setItems] = useState<PricebookItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<PricebookItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState(filterByType || 'All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [categories, setCategories] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [selectedItems, setSelectedItems] = useState<PricebookItem[]>([]);
  const modalRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dataLoadedRef = useRef(false);
  
  // Initialize selected items from preSelected
  useEffect(() => {
    if (isOpen && preSelectedIds.length > 0 && items.length > 0) {
      const preSelectedItems = items.filter(
        (item) => preSelectedIds.includes(item.id)
      );
      // Only update if different
      if (
        preSelectedItems.length !== selectedItems.length ||
        !preSelectedItems.every((item, idx) => item.id === selectedItems[idx]?.id)
      ) {
        setSelectedItems(preSelectedItems);
      }
    } else if (isOpen && preSelectedIds.length === 0 && selectedItems.length > 0) {
      setSelectedItems([]);
    }
  }, [isOpen, preSelectedIds, items, selectedItems]);
  
  // Focus search input when modal opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  // Handle click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);  // Fetch pricebook items
  useEffect(() => {
    // Skip if not open
    if (!isOpen) return;
    
    let isMounted = true;
    
    // Don't refetch if we already have data
    if (dataLoadedRef.current && items.length > 0) {
      return;
    }
    
    const fetchPricebookItems = async () => {
      try {
        setIsLoading(true);
        
        // Add a small delay before starting requests to avoid overloading the server
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const response = await pricebookAPI.getAll();
        
        if (!isMounted) return;
        
        // Apply initial filters based on props
        let fetchedItems = response.data;
        
        // Filter out excluded items if any
        if (excludeIds.length > 0) {
          fetchedItems = fetchedItems.filter((item: PricebookItem) => !excludeIds.includes(item.id));
        }
        
        // Apply type filter if specified
        if (filterByType) {
          fetchedItems = fetchedItems.filter((item: PricebookItem) => item.type === filterByType);
        }
        
        // Apply taxable filter if specified
        if (showTaxableOnly) {
          fetchedItems = fetchedItems.filter((item: PricebookItem) => item.isTaxable);
        }
          setItems(fetchedItems);
        setFilteredItems(fetchedItems);
        
        // Mark data as loaded
        dataLoadedRef.current = true;

        // Process preSelected items if needed
        if (preSelectedIds.length > 0) {
          const preSelectedItems = fetchedItems.filter(
            (item: PricebookItem) => preSelectedIds.includes(item.id)
          );
          setSelectedItems(preSelectedItems);
        }
      } catch (error) {
        if (!isMounted) return;
        console.error('Error fetching pricebook items:', error);
        // Show some UI feedback about the error
        setItems([]);
        setFilteredItems([]);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    const fetchMetadata = async () => {
      try {
        // Only fetch metadata if we don't already have it
        if (categories.length > 0 && types.length > 0) {
          return;
        }
        
        // Add a small delay to prevent simultaneous requests
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const response = await pricebookAPI.getMetadata();
        
        if (!isMounted) return;
        
        setCategories(response.data.categories || []);
        setTypes(response.data.types || []);
      } catch (error) {
        if (isMounted) {
          console.error('Error fetching metadata:', error);
        }
      }
    };

    // Only fetch once when component opens
    fetchPricebookItems();
    fetchMetadata();
      return () => {
      isMounted = false;
    };
  }, [isOpen, items.length, excludeIds, filterByType, showTaxableOnly, preSelectedIds, categories.length, types.length]);
  // Filter items based on search and filters
  useEffect(() => {
    if (!items.length) return;

    // Debounce filtering to prevent excessive processing
    const debounceTimeout = setTimeout(() => {
      let result = [...items];
      
      // Apply search term
      if (searchTerm) {
        const lowercaseSearch = searchTerm.toLowerCase();
        result = result.filter(item => 
          item.name.toLowerCase().includes(lowercaseSearch) ||
          (item.description && item.description.toLowerCase().includes(lowercaseSearch)) ||
          (item.modelNumber && item.modelNumber.toLowerCase().includes(lowercaseSearch)) ||
          (item.category && item.category.toLowerCase().includes(lowercaseSearch)) ||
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
    }, 150); // 150ms debounce
    
    return () => clearTimeout(debounceTimeout);
  }, [items, searchTerm, typeFilter, categoryFilter]);

  // Handle item selection - single mode
  const handleSelect = (item: PricebookItem) => {
    if (!allowMultiSelect) {
      onItemSelect(item);
      onClose();
    } else {
      // Toggle item selection
      const isAlreadySelected = selectedItems.some(selectedItem => selectedItem.id === item.id);
      
      if (isAlreadySelected) {
        setSelectedItems(prev => prev.filter(i => i.id !== item.id));
      } else {
        setSelectedItems(prev => [...prev, item]);
      }
    }
  };
  
  // Handle multi-select done
  const handleMultiSelectDone = () => {
    if (onMultipleItemsSelect) {
      onMultipleItemsSelect(selectedItems);
    }
    onClose();
  };
  
  // Check if an item is selected
  const isItemSelected = (item: PricebookItem) => {
    return selectedItems.some(selectedItem => selectedItem.id === item.id);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div 
        ref={modalRef}
        className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b flex justify-between items-center bg-gray-50">
          <h2 className="text-xl font-bold text-gray-800 flex items-center">
            <TagIcon className="w-6 h-6 mr-2 text-blue-600" />
            {title}
          </h2>
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-full p-1"
            aria-label="Close modal"
          >
            <XIcon className="w-6 h-6" />
          </button>
        </div>
        
        {/* Search and Filters */}
        <div className="px-6 py-4 border-b">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-grow relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <SearchIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search by name, description, model, brand, etc..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-blue-500 focus:border-blue-500 shadow-sm"
              />
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="flex items-center mr-1">
                <FilterIcon className="h-5 w-5 text-gray-400 mr-2" />
                <span className="text-sm text-gray-500 hidden sm:inline">Filter:</span>
              </div>
              
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                disabled={!!filterByType}
                className={`form-select rounded-md border-gray-300 py-2 text-sm focus:ring-blue-500 focus:border-blue-500 ${filterByType ? 'bg-gray-100' : ''}`}
              >
                <option value="All">All Types</option>
                {types.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="form-select rounded-md border-gray-300 py-2 text-sm focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="All">All Categories</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              
              {(typeFilter !== 'All' && !filterByType || categoryFilter !== 'All' || searchTerm) && (
                <button
                  onClick={() => {
                    if (!filterByType) setTypeFilter('All');
                    setCategoryFilter('All');
                    setSearchTerm('');
                  }}
                  className="text-sm text-blue-600 hover:text-blue-800 flex items-center py-2 px-3 rounded-md hover:bg-blue-50 transition-colors"
                >
                  <XIcon className="h-4 w-4 mr-1" />
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
        
        {/* Selected Items Summary (only for multi-select) */}
        {allowMultiSelect && selectedItems.length > 0 && (
          <div className="px-6 py-2 bg-blue-50 border-b flex justify-between items-center">
            <span className="text-sm text-blue-700">
              <span className="font-semibold">{selectedItems.length}</span> item{selectedItems.length !== 1 ? 's' : ''} selected
            </span>
            <button
              onClick={() => setSelectedItems([])}
              className="text-xs text-blue-600 hover:text-blue-800 flex items-center"
            >
              Clear selection
            </button>
          </div>
        )}
        
        {/* Items List */}
        <div className="flex-1 overflow-auto p-4">
          {isLoading ? (
            <div className="animate-pulse space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-100 rounded-lg"></div>
              ))}
            </div>
          ) : filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-3">
              {filteredItems.map(item => (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  className={`border rounded-lg p-4 hover:bg-gray-50 cursor-pointer transition duration-150 ease-in-out ${
                    isItemSelected(item) ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center">
                        {allowMultiSelect && (
                          <div className={`inline-flex h-5 w-5 items-center justify-center rounded ${
                            isItemSelected(item) ? 'bg-blue-600' : 'border border-gray-300'
                          } mr-3`}>
                            {isItemSelected(item) && (
                              <CheckIcon className="h-4 w-4 text-white" />
                            )}
                          </div>
                        )}
                        <h3 className="font-medium text-gray-900">{item.name}</h3>
                      </div>
                      
                      {item.description && (
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">{item.description}</p>
                      )}
                      
                      <div className="flex flex-wrap gap-2 mt-2">
                        {item.type && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {item.type}
                          </span>
                        )}
                        
                        {item.category && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            {item.category}
                          </span>
                        )}
                        
                        {item.isInventoried && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                            <CubeIcon className="h-3 w-3 mr-1" />
                            Inventoried
                          </span>
                        )}
                        
                        {item.isBookable && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            <BadgeCheckIcon className="h-3 w-3 mr-1" />
                            Bookable
                          </span>
                        )}
                      </div>
                      
                      {item.modelNumber && (
                        <div className="mt-2 text-xs text-gray-500">
                          Model: {item.modelNumber}
                          {item.brand && ` • Brand: ${item.brand}`}
                        </div>
                      )}
                    </div>
                    
                    <div className="text-right ml-4">
                      <div className="font-bold text-gray-900">{formatCurrency(item.price)}</div>
                      <div className="text-xs text-gray-500">Cost: {formatCurrency(item.cost)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="rounded-full bg-gray-100 p-4 mb-4 mx-auto w-16 h-16 flex items-center justify-center">
                <TagIcon className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-1">No items found</h3>
              <p className="text-sm text-gray-500 max-w-md mx-auto">
                No items match your current search criteria. Try adjusting your filters or search terms.
              </p>
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="px-6 py-4 border-t bg-gray-50 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-md transition-colors"
          >
            Cancel
          </button>
          
          {allowMultiSelect && (
            <button
              onClick={handleMultiSelectDone}
              disabled={selectedItems.length === 0}
              className={`px-4 py-2 rounded-md transition-colors flex items-center ${
                selectedItems.length > 0 
                  ? 'bg-blue-600 text-white hover:bg-blue-700' 
                  : 'bg-blue-300 text-white cursor-not-allowed'
              }`}
            >
              <CheckIcon className="w-5 h-5 mr-1" />
              Select {selectedItems.length > 0 ? `(${selectedItems.length})` : ''}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PricebookSelector;
