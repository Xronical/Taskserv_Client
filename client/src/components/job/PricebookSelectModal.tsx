import React, { useState, useEffect } from 'react';
import { Button } from '../Button';
import { 
  SearchIcon, XIcon, TagIcon, CubeIcon, BadgeCheckIcon,
  ViewGridIcon, ViewListIcon, SortAscendingIcon, SortDescendingIcon,
  FilterIcon, StarIcon, SparklesIcon, PlusIcon, AdjustmentsIcon
} from '@heroicons/react/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/solid';
import { pricebookAPI } from '../../utils/apiConfig';
import { formatCurrency } from '../../utils/formatters';

interface PricebookItem {
  id: number;
  name: string;
  description?: string;
  price: number;
  cost: number;
  isTaxable: boolean;
  category?: string;
  brand?: string;
  type?: string;
  modelNumber?: string;
  isInventoried?: boolean;
  isBookable?: boolean;
  isActive?: boolean;
  unit?: string;
}

interface PricebookSelectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectItem: (item: PricebookItem) => void;
  onCreateCustom: () => void;
}

const PricebookSelectModal: React.FC<PricebookSelectModalProps> = ({
  isOpen,
  onClose,
  onSelectItem,
  onCreateCustom
}) => {
  const [pricebookItems, setPricebookItems] = useState<PricebookItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<PricebookItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'category'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [favorites, setFavorites] = useState<number[]>([]);  const [categories, setCategories] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  useEffect(() => {
    if (isOpen) {
      fetchPricebookItems();
    }
  }, [isOpen]);

  // Filter and sort items
  useEffect(() => {
    let result = [...pricebookItems];
    
    // Apply search filter
    if (searchTerm) {
      const lowercaseSearch = searchTerm.toLowerCase();
      result = result.filter(item => 
        item.name.toLowerCase().includes(lowercaseSearch) ||
        (item.description && item.description.toLowerCase().includes(lowercaseSearch)) ||
        (item.category && item.category.toLowerCase().includes(lowercaseSearch)) ||
        (item.brand && item.brand.toLowerCase().includes(lowercaseSearch)) ||
        (item.modelNumber && item.modelNumber.toLowerCase().includes(lowercaseSearch))
      );
    }

    // Apply category filter
    if (categoryFilter !== 'All') {
      result = result.filter(item => item.category === categoryFilter);
    }

    // Apply type filter
    if (typeFilter !== 'All') {
      result = result.filter(item => item.type === typeFilter);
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
        case 'category':
          aVal = (a.category || '').toLowerCase();
          bVal = (b.category || '').toLowerCase();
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
  }, [pricebookItems, searchTerm, categoryFilter, typeFilter, sortBy, sortOrder]);
  const fetchPricebookItems = async () => {
    setIsLoading(true);
    try {
      const response = await pricebookAPI.getAll();
      const items = response.data || [];
      setPricebookItems(items);
        // Extract unique categories and types
      const uniqueCategories = [...new Set(items.map((item: PricebookItem) => item.category).filter(Boolean))] as string[];
      const uniqueTypes = [...new Set(items.map((item: PricebookItem) => item.type).filter(Boolean))] as string[];
      setCategories(uniqueCategories);
      setTypes(uniqueTypes);
    } catch (error) {
      console.error('Error fetching pricebook items:', error);
      setPricebookItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSort = (field: 'name' | 'price' | 'category') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const toggleFavorite = (itemId: number, event: React.MouseEvent) => {
    event.stopPropagation();
    setFavorites(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };
  const clearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('All');
    setTypeFilter('All');
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Enhanced Header */}
        <div className="px-6 py-6 border-b bg-gradient-to-r from-blue-50 to-indigo-50 rounded-t-2xl">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl text-white">
                <TagIcon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-800">Select from Pricebook</h3>
                <p className="text-sm text-gray-600 mt-1">
                  {isLoading ? 'Loading items...' : `${filteredItems.length} of ${pricebookItems.length} items`}
                </p>
              </div>
            </div>
            <button 
              className="text-gray-400 hover:text-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-full p-2 hover:bg-white/50"
              onClick={onClose}
            >
              <XIcon className="w-6 h-6" />
            </button>
          </div>
        </div>        {/* Enhanced Search and Filters */}
        <div className="px-6 py-4 border-b bg-gray-50/50">
          <div className="flex flex-col space-y-4">
            {/* Main search and view controls */}
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-grow relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <SearchIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input 
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm transition-all placeholder-gray-500"
                  type="text" 
                  placeholder="Search items by name, description, model, brand..." 
                  value={searchTerm} 
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              
              <div className="flex items-center space-x-3">
                {/* View Toggle */}
                <div className="flex bg-gray-200 rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-md transition-all ${
                      viewMode === 'list' 
                        ? 'bg-white text-blue-600 shadow-sm' 
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <ViewListIcon className="h-5 w-5" />
                  </button>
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
                </div>

                {/* Filters Toggle */}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`px-4 py-2 rounded-lg flex items-center space-x-2 transition-all ${
                    showFilters 
                      ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                      : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <AdjustmentsIcon className="h-5 w-5" />
                  <span className="hidden sm:inline">Filters</span>
                </button>
              </div>
            </div>

            {/* Filters Panel */}
            {showFilters && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-medium text-gray-700">Filter by:</span>
                    
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className="form-select rounded-lg border-gray-300 py-2 px-3 text-sm focus:ring-blue-500 focus:border-blue-500"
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
                      {(['name', 'price', 'category'] as const).map((field) => (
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
                  {(searchTerm || categoryFilter !== 'All' || typeFilter !== 'All') && (
                    <button
                      onClick={clearFilters}
                      className="text-sm text-blue-600 hover:text-blue-800 flex items-center py-2 px-3 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      <XIcon className="h-4 w-4 mr-1" />
                      Clear filters
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>        {/* Items Display */}
        <div className="max-h-96 overflow-y-auto border border-gray-200 rounded-xl bg-white">
          {isLoading ? (
            <div className="px-6 py-12 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-gradient-to-r from-blue-500 to-purple-600 mr-3"></div>
              <span className="text-gray-600 font-medium">Loading pricebook items...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <SearchIcon className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm ? 'No matching items found' : 'No pricebook items available'}
              </h3>
              <p className="text-gray-500">
                {searchTerm ? 'Try adjusting your search or filters' : 'Start by adding items to your pricebook'}
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            /* Grid View */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
              {filteredItems.map(item => {
                const isFavorite = favorites.includes(item.id);
                const margin = item.cost ? ((item.price - item.cost) / item.price) * 100 : 0;
                
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-gray-200 rounded-xl hover:shadow-lg transition-all duration-200 hover:border-blue-300 group"
                  >
                    <div className="p-4">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                            {item.name}
                          </h3>
                          {item.description && (
                            <p className="text-sm text-gray-500 line-clamp-2 mt-1">
                              {item.description}
                            </p>
                          )}
                        </div>                        <button
                          onClick={(e) => toggleFavorite(item.id, e)}
                          className={`ml-2 p-1 rounded-full transition-colors ${
                            isFavorite
                              ? 'text-yellow-500 hover:text-yellow-600'
                              : 'text-gray-300 hover:text-yellow-400'
                          }`}
                        >
                          <StarIcon className={`h-5 w-5 ${isFavorite ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      {/* Properties */}
                      <div className="flex flex-wrap gap-2 mb-3">
                        {item.category && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            <TagIcon className="h-3 w-3 mr-1" />
                            {item.category}
                          </span>
                        )}
                        {item.type && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            {item.type}
                          </span>
                        )}
                        {item.unit && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                            {item.unit}
                          </span>
                        )}
                      </div>

                      {/* Pricing */}
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-500">Price:</span>
                          <span className="text-lg font-bold text-gray-900">
                            {formatCurrency(item.price)}
                          </span>
                        </div>
                        {item.cost && (
                          <>
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-500">Cost:</span>
                              <span className="text-sm text-gray-700">
                                {formatCurrency(item.cost)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-gray-500">Margin:</span>
                              <span className={`text-sm font-medium ${
                                margin > 0 ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {margin.toFixed(1)}%
                              </span>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => onSelectItem(item)}
                        className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-medium py-2 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 shadow-md hover:shadow-lg"
                      >
                        Select Item
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="divide-y divide-gray-200">
              {filteredItems.map(item => {
                const isFavorite = favorites.includes(item.id);
                const margin = item.cost ? ((item.price - item.cost) / item.price) * 100 : 0;
                
                return (
                  <div
                    key={item.id}
                    className="p-4 hover:bg-gray-50 transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      {/* Item Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                                {item.name}
                              </h3>                              <button
                                onClick={(e) => toggleFavorite(item.id, e)}
                                className={`p-1 rounded-full transition-colors ${
                                  isFavorite
                                    ? 'text-yellow-500 hover:text-yellow-600'
                                    : 'text-gray-300 hover:text-yellow-400'
                                }`}
                              >
                                <StarIcon className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                              </button>
                            </div>
                            
                            {item.description && (
                              <p className="text-sm text-gray-500 truncate mt-1">
                                {item.description}
                              </p>
                            )}

                            {/* Properties */}
                            <div className="flex flex-wrap gap-2 mt-2">
                              {item.category && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                  <TagIcon className="h-3 w-3 mr-1" />
                                  {item.category}
                                </span>
                              )}
                              {item.type && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  {item.type}
                                </span>
                              )}
                              {item.unit && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                                  {item.unit}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Pricing and Actions */}
                      <div className="flex items-center space-x-6 ml-4">
                        <div className="text-right">
                          <div className="text-lg font-bold text-gray-900">
                            {formatCurrency(item.price)}
                          </div>
                          {item.cost && (
                            <div className="text-sm text-gray-500">
                              Cost: {formatCurrency(item.cost)}
                            </div>
                          )}
                          {item.cost && (
                            <div className={`text-sm font-medium ${
                              margin > 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {margin.toFixed(1)}% margin
                            </div>
                          )}
                        </div>
                        
                        <button
                          onClick={() => onSelectItem(item)}
                          className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-medium py-2 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 shadow-md hover:shadow-lg"
                        >
                          Select
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
          {/* Footer */}
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-t border-gray-200 px-6 py-4 rounded-b-2xl">
          <div className="flex flex-col sm:flex-row justify-between items-center space-y-3 sm:space-y-0">
            <div className="flex items-center space-x-4">
              <Button 
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-medium px-6 py-2 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 transform hover:scale-105"
                onClick={onCreateCustom}
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Create Custom Item
              </Button>
              
              {/* Stats */}
              <div className="hidden sm:flex items-center space-x-4 text-sm text-gray-600">
                <div className="flex items-center space-x-1">
                  <CubeIcon className="h-4 w-4" />
                  <span>{filteredItems.length} items</span>
                </div>
                {favorites.length > 0 && (
                  <div className="flex items-center space-x-1">
                    <StarIcon className="h-4 w-4 text-yellow-500" />
                    <span>{favorites.length} favorites</span>
                  </div>
                )}
              </div>
            </div>
            
            <Button 
              className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium px-6 py-2 rounded-xl shadow-sm hover:shadow-md transition-all duration-200" 
              onClick={onClose}
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricebookSelectModal;
