import React, { useState, useEffect, useRef } from 'react';
import { pricebookAPI } from '../utils/apiConfig';
import { formatCurrency } from '../utils/formatters';
import { 
  SearchIcon, XIcon, CheckIcon, FilterIcon, 
  TagIcon, CubeIcon, BadgeCheckIcon, ViewGridIcon,
  SortAscendingIcon, SortDescendingIcon, StarIcon,
  SparklesIcon, AdjustmentsIcon, RefreshIcon
} from '@heroicons/react/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/solid';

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
}) => {  const [items, setItems] = useState<PricebookItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<PricebookItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState(filterByType || 'All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [categories, setCategories] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [selectedItems, setSelectedItems] = useState<PricebookItem[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'type'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [favorites, setFavorites] = useState<number[]>([]);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000]);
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
  }, [isOpen, items.length, excludeIds, filterByType, showTaxableOnly, preSelectedIds, categories.length, types.length]);  // Filter items based on search and filters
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

      // Apply price range filter
      if (priceRange[0] > 0 || priceRange[1] < 10000) {
        result = result.filter(item => item.price >= priceRange[0] && item.price <= priceRange[1]);
      }
      
      // Apply sorting
      result.sort((a, b) => {
        let aVal: any, bVal: any;
        
        switch (sortBy) {
          case 'name':
            aVal = a.name.toLowerCase();
            bVal = b.name.toLowerCase();
            break;
          case 'price':
            aVal = a.price;
            bVal = b.price;
            break;
          case 'type':
            aVal = a.type.toLowerCase();
            bVal = b.type.toLowerCase();
            break;
          default:
            aVal = a.name.toLowerCase();
            bVal = b.name.toLowerCase();
        }
        
        if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
        return 0;
      });
      
      setFilteredItems(result);
    }, 150); // 150ms debounce
    
    return () => clearTimeout(debounceTimeout);
  }, [items, searchTerm, typeFilter, categoryFilter, priceRange, sortBy, sortOrder]);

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

  // Toggle favorite
  const toggleFavorite = (itemId: number, event: React.MouseEvent) => {
    event.stopPropagation();
    setFavorites(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  // Handle sorting
  const handleSort = (field: 'name' | 'price' | 'type') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  // Clear all filters
  const clearAllFilters = () => {
    if (!filterByType) setTypeFilter('All');
    setCategoryFilter('All');
    setSearchTerm('');
    setPriceRange([0, 10000]);
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div 
        ref={modalRef}
        className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[95vh] flex flex-col"
      >
        {/* Enhanced Header with gradient */}
        <div className="px-6 py-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50 rounded-t-2xl">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl text-white">
                <TagIcon className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
                <p className="text-sm text-gray-600 mt-1">
                  {isLoading ? 'Loading items...' : `${filteredItems.length} of ${items.length} items`}
                </p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-full p-2 hover:bg-white/50"
              aria-label="Close modal"
            >
              <XIcon className="w-6 h-6" />
            </button>
          </div>
        </div>
          {/* Enhanced Search and Filters */}
        <div className="px-6 py-5 border-b bg-gray-50/50">
          {/* Main search bar */}
          <div className="flex flex-col space-y-4">
            <div className="flex flex-col lg:flex-row gap-4">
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
                  className="block w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm transition-all"
                />
              </div>
              
              {/* View Toggle & Advanced Filters Button */}
              <div className="flex items-center space-x-3">
                <div className="flex bg-gray-200 rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-md transition-all ${
                      viewMode === 'grid' 
                        ? 'bg-white text-blue-600 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <ViewGridIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-md transition-all ${
                      viewMode === 'list' 
                        ? 'bg-white text-blue-600 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <TagIcon className="h-5 w-5" />
                  </button>
                </div>
                
                <button
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  className={`px-4 py-2 rounded-lg flex items-center space-x-2 transition-all ${
                    showAdvancedFilters 
                      ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                      : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <AdjustmentsIcon className="h-5 w-5" />
                  <span className="hidden sm:inline">Filters</span>
                </button>
              </div>
            </div>

            {/* Quick Filters Row */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-3">
                <span className="text-sm font-medium text-gray-700">Quick filters:</span>
                
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  disabled={!!filterByType}
                  className={`form-select rounded-lg border-gray-300 py-2 px-3 text-sm focus:ring-blue-500 focus:border-blue-500 ${filterByType ? 'bg-gray-100' : ''}`}
                >
                  <option value="All">All Types</option>
                  {types.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="form-select rounded-lg border-gray-300 py-2 px-3 text-sm focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="All">All Categories</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              {/* Sort Controls */}
              <div className="flex items-center space-x-2 ml-auto">
                <span className="text-sm text-gray-500">Sort by:</span>
                <div className="flex space-x-1">
                  {(['name', 'price', 'type'] as const).map((field) => (
                    <button
                      key={field}
                      onClick={() => handleSort(field)}
                      className={`px-3 py-1 rounded-md text-sm flex items-center space-x-1 transition-all ${
                        sortBy === field 
                          ? 'bg-blue-100 text-blue-700' 
                          : 'text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      <span className="capitalize">{field}</span>
                      {sortBy === field && (
                        sortOrder === 'asc' 
                          ? <SortAscendingIcon className="h-4 w-4" />
                          : <SortDescendingIcon className="h-4 w-4" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Clear Filters */}
              {(typeFilter !== 'All' && !filterByType || categoryFilter !== 'All' || searchTerm || priceRange[0] > 0 || priceRange[1] < 10000) && (
                <button
                  onClick={clearAllFilters}
                  className="text-sm text-blue-600 hover:text-blue-800 flex items-center py-2 px-3 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  <RefreshIcon className="h-4 w-4 mr-1" />
                  Clear all
                </button>
              )}
            </div>

            {/* Advanced Filters Panel */}
            {showAdvancedFilters && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 flex items-center">
                  <AdjustmentsIcon className="h-4 w-4 mr-2" />
                  Advanced Filters
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Price Range */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Price Range</label>
                    <div className="flex items-center space-x-3">
                      <input
                        type="number"
                        placeholder="Min"
                        value={priceRange[0]}
                        onChange={(e) => setPriceRange([Number(e.target.value) || 0, priceRange[1]])}
                        className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-blue-500 focus:border-blue-500"
                      />
                      <span className="text-gray-500">to</span>
                      <input
                        type="number"
                        placeholder="Max"
                        value={priceRange[1]}
                        onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value) || 10000])}
                        className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  
                  {/* Quick Property Filters */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Properties</label>
                    <div className="flex flex-wrap gap-2">
                      <button className="px-3 py-1 text-xs rounded-full border border-gray-300 hover:bg-gray-50 transition-colors">
                        <CubeIcon className="h-3 w-3 inline mr-1" />
                        Inventoried
                      </button>
                      <button className="px-3 py-1 text-xs rounded-full border border-gray-300 hover:bg-gray-50 transition-colors">
                        <BadgeCheckIcon className="h-3 w-3 inline mr-1" />
                        Bookable
                      </button>
                      <button className="px-3 py-1 text-xs rounded-full border border-gray-300 hover:bg-gray-50 transition-colors">
                        <SparklesIcon className="h-3 w-3 inline mr-1" />
                        Taxable
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
          {/* Enhanced Selected Items Summary */}
        {allowMultiSelect && selectedItems.length > 0 && (
          <div className="px-6 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border-b flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full">
                <CheckIcon className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <span className="text-sm font-semibold text-blue-800">
                  {selectedItems.length} item{selectedItems.length !== 1 ? 's' : ''} selected
                </span>
                <span className="text-xs text-blue-600 ml-2">
                  Total: {formatCurrency(selectedItems.reduce((sum, item) => sum + item.price, 0))}
                </span>
              </div>
            </div>
            <button
              onClick={() => setSelectedItems([])}
              className="text-xs text-blue-600 hover:text-blue-800 flex items-center px-3 py-1 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <XIcon className="h-4 w-4 mr-1" />
              Clear selection
            </button>
          </div>
        )}
          {/* Enhanced Items List */}
        <div className="flex-1 overflow-auto p-6">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className={`animate-pulse ${viewMode === 'grid' ? 'h-32' : 'h-20'} bg-gray-100 rounded-xl`}></div>
              ))}
            </div>
          ) : filteredItems.length > 0 ? (
            <div className={viewMode === 'grid' 
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              : "space-y-3"
            }>
              {filteredItems.map(item => (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  className={`border rounded-xl p-4 cursor-pointer transition-all duration-200 group relative ${
                    isItemSelected(item) 
                      ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-lg scale-[1.02]' 
                      : 'border-gray-200 hover:border-gray-300 hover:shadow-md hover:-translate-y-1'
                  } ${viewMode === 'grid' ? 'min-h-[140px]' : ''}`}
                >
                  {/* Favorite Button */}
                  <button
                    onClick={(e) => toggleFavorite(item.id, e)}
                    className="absolute top-3 right-3 p-1 rounded-full hover:bg-white/80 transition-colors z-10"
                  >
                    {favorites.includes(item.id) ? (
                      <StarIconSolid className="h-5 w-5 text-yellow-400" />
                    ) : (
                      <StarIcon className="h-5 w-5 text-gray-300 group-hover:text-gray-400" />
                    )}
                  </button>

                  <div className={`flex ${viewMode === 'grid' ? 'flex-col' : 'items-center'} ${viewMode === 'grid' ? 'h-full' : ''}`}>
                    <div className="flex-1">
                      <div className="flex items-center mb-2">
                        {allowMultiSelect && (
                          <div className={`inline-flex h-5 w-5 items-center justify-center rounded mr-3 transition-all ${
                            isItemSelected(item) 
                              ? 'bg-blue-600 scale-110' 
                              : 'border-2 border-gray-300 group-hover:border-blue-400'
                          }`}>
                            {isItemSelected(item) && (
                              <CheckIcon className="h-3 w-3 text-white" />
                            )}
                          </div>
                        )}
                        <h3 className={`font-semibold text-gray-900 ${viewMode === 'grid' ? 'text-base' : 'text-sm'} pr-8`}>
                          {item.name}
                        </h3>
                      </div>
                      
                      {item.description && (
                        <p className={`text-gray-600 mb-3 ${viewMode === 'grid' ? 'text-sm line-clamp-2' : 'text-xs line-clamp-1'}`}>
                          {item.description}
                        </p>
                      )}
                      
                      <div className={`flex flex-wrap gap-2 ${viewMode === 'grid' ? 'mb-3' : 'mb-2'}`}>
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
                            Stocked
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
                        <div className={`text-gray-500 ${viewMode === 'grid' ? 'text-xs' : 'text-xs'} ${viewMode === 'grid' ? 'mt-auto' : ''}`}>
                          Model: {item.modelNumber}
                          {item.brand && ` • ${item.brand}`}
                        </div>
                      )}
                    </div>
                    
                    <div className={`${viewMode === 'grid' ? 'mt-auto pt-3 text-right' : 'text-right ml-4'}`}>
                      <div className={`font-bold text-gray-900 ${viewMode === 'grid' ? 'text-lg' : 'text-base'}`}>
                        {formatCurrency(item.price)}
                      </div>
                      <div className="text-xs text-gray-500">
                        Cost: {formatCurrency(item.cost)}
                      </div>
                      {item.price > item.cost && (
                        <div className="text-xs text-green-600 font-medium">
                          +{Math.round(((item.price - item.cost) / item.cost) * 100)}% margin
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Selection Overlay */}
                  {isItemSelected(item) && (
                    <div className="absolute inset-0 bg-blue-500/10 rounded-xl pointer-events-none"></div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="rounded-full bg-gradient-to-br from-gray-100 to-gray-200 p-6 mb-6 mx-auto w-20 h-20 flex items-center justify-center">
                <TagIcon className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No items found</h3>
              <p className="text-gray-500 max-w-md mx-auto mb-6">
                No items match your current search criteria. Try adjusting your filters or search terms.
              </p>
              {(searchTerm || typeFilter !== 'All' || categoryFilter !== 'All') && (
                <button
                  onClick={clearAllFilters}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <RefreshIcon className="h-4 w-4 mr-2" />
                  Clear all filters
                </button>
              )}
            </div>
          )}
        </div>
          {/* Enhanced Footer */}
        <div className="px-6 py-4 border-t bg-gradient-to-r from-gray-50 to-gray-100 rounded-b-2xl flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">
              Showing {filteredItems.length} of {items.length} items
            </span>
            {favorites.length > 0 && (
              <span className="text-sm text-yellow-600 flex items-center">
                <StarIconSolid className="h-4 w-4 mr-1" />
                {favorites.length} favorited
              </span>
            )}
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-xl transition-colors font-medium"
            >
              Cancel
            </button>
            
            {allowMultiSelect && (
              <button
                onClick={handleMultiSelectDone}
                disabled={selectedItems.length === 0}
                className={`px-6 py-2 rounded-xl transition-all flex items-center font-medium ${
                  selectedItems.length > 0 
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-lg' 
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <CheckIcon className="w-5 h-5 mr-2" />
                Select {selectedItems.length > 0 ? `(${selectedItems.length})` : ''}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricebookSelector;
