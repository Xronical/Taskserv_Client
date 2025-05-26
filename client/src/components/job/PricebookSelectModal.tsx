import React, { useState, useEffect } from 'react';
import { Button } from '../Button';
import { SearchIcon } from '@heroicons/react/outline';
import { pricebookAPI } from '../../utils/apiConfig';

interface PricebookItem {
  id: number;
  name: string;
  description?: string;
  price: number;
  cost: number;
  isTaxable: boolean;
  category?: string;
  brand?: string;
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
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchPricebookItems();
    }
  }, [isOpen]);

  const fetchPricebookItems = async () => {
    setIsLoading(true);
    try {
      console.log('Fetching pricebook items...');
      const response = await pricebookAPI.getAll();
      setPricebookItems(response.data || []);
    } catch (error) {
      console.error('Error fetching pricebook items:', error);
      setPricebookItems([]);
    } finally {
      setIsLoading(false);
    }
  };
  const filteredItems = searchTerm 
    ? pricebookItems.filter(item => 
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.category && item.category.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    : pricebookItems;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Select from Pricebook</h3>
          <button 
            className="text-gray-400 hover:text-gray-600"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        
        <div className="relative mb-4">
          <input 
            className="w-full border rounded p-3 pl-10 focus:ring-2 focus:ring-yellow-400"
            type="text" 
            placeholder="Search pricebook items..." 
            value={searchTerm} 
            onChange={e => setSearchTerm(e.target.value)}
          />
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
            <SearchIcon className="h-5 w-5" />
          </div>
        </div>
        
        <div className="max-h-96 overflow-y-auto border rounded mb-4">
          {isLoading ? (
            <div className="px-6 py-12 text-center">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-yellow-500 mr-3"></div>
              <span>Loading pricebook items...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-500">
              {searchTerm ? 'No matching items found' : 'No pricebook items available'}
            </div>
          ) : (
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-medium text-gray-500">Name</th>
                  <th className="px-4 py-3 text-right text-sm font-medium text-gray-500">Price</th>
                  <th className="px-4 py-3 text-center text-sm font-medium text-gray-500">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map(item => (
                  <tr key={item.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm">
                      <div className="font-medium">{item.name}</div>
                      {item.description && (
                        <div className="text-xs text-gray-500 truncate">{item.description}</div>
                      )}
                      {item.category && (
                        <span className="inline-block text-xs px-2 py-0.5 bg-gray-100 rounded-full mt-1 text-gray-600">
                          {item.category}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-right">${item.price.toFixed(2)}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        className="bg-[#FFD600] hover:bg-[#E6C200] text-xs font-medium text-gray-900 px-3 py-1 rounded"
                        onClick={() => onSelectItem(item)}
                      >
                        Select
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        
        <div className="flex justify-between">
          <Button 
            className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 rounded-xl"
            onClick={onCreateCustom}
          >
            Create Custom Item
          </Button>
          <Button 
            className="bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl" 
            onClick={onClose}
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PricebookSelectModal;
