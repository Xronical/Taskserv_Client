import React, { useState, useEffect, useRef } from 'react';
import { ChevronDownIcon } from '@heroicons/react/outline';

interface TaxRate {
  id: number;
  name: string;
  rate: number;
  isDefault: boolean;
}

interface TaxRateSelectorProps {
  taxRates: TaxRate[];
  selectedTaxRate: TaxRate | null;
  onSelectTaxRate: (taxRate: TaxRate) => void;
}

const TaxRateSelector: React.FC<TaxRateSelectorProps> = ({
  taxRates,
  selectedTaxRate,
  onSelectTaxRate
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const isFirstRender = useRef(true);

  // Handle clicks outside and scroll events
  useEffect(() => {
    // This effect will handle showing/hiding the dropdown
    // and add a scroll event listener to hide dropdown on page scroll
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleScroll = () => {
      if (isOpen) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);    window.addEventListener('scroll', handleScroll, true);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen]);  // Set a default tax rate if none is selected but options are available
  useEffect(() => {
    if (taxRates.length > 0 && isFirstRender.current && !selectedTaxRate) {
      // Only set default rate if no rate is currently selected and this is the first render
      const defaultRate = taxRates.find(rate => rate.isDefault);
      if (defaultRate) {
        onSelectTaxRate(defaultRate);
      }
      isFirstRender.current = false;
    }
  }, [taxRates, selectedTaxRate, onSelectTaxRate]);

  // Reset first render flag when selectedTaxRate changes externally
  useEffect(() => {
    if (selectedTaxRate) {
      isFirstRender.current = false;
    }
  }, [selectedTaxRate]);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-yellow-500"
      >
        <span>
          {selectedTaxRate ? (
            <span className="flex items-center">
              <span className="font-medium">{selectedTaxRate.name}</span>
              <span className="ml-1 text-gray-500">({selectedTaxRate.rate.toFixed(2)}%)</span>
              {selectedTaxRate.isDefault && (
                <span className="ml-1 text-xs text-gray-400">(Default)</span>
              )}
            </span>
          ) : (
            'Select Tax Rate'
          )}
        </span>
        <ChevronDownIcon className="w-4 h-4 ml-2" />
      </button>

      {isOpen && (
        <div className="absolute z-[9999] w-full top-[100%] mt-1 bg-white border border-gray-300 rounded-md shadow-xl">
          {taxRates.length === 0 ? (
            <div className="px-4 py-2 text-sm text-gray-500">No tax rates available</div>
          ) : (
            <ul className="max-h-60 overflow-auto py-1">
              {taxRates.map((taxRate) => (
                <li
                  key={taxRate.id}
                  onClick={() => {
                    onSelectTaxRate(taxRate);
                    setIsOpen(false);
                  }}
                  className={`px-4 py-2 text-sm cursor-pointer hover:bg-gray-100 ${
                    selectedTaxRate?.id === taxRate.id ? 'bg-yellow-50' : ''
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span>{taxRate.name}</span>
                    <span className="text-gray-600">{taxRate.rate}%</span>
                  </div>
                  {taxRate.isDefault && (
                    <span className="text-xs text-gray-500">Default</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}    </div>
  );
};

export default TaxRateSelector;
