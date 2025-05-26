import React, { useState, useEffect, useRef } from 'react';

interface AutocompleteOption {
  id: string | number;
  label: string;
  value: string;
}

interface AutocompleteInputProps {
  options: AutocompleteOption[];
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSelect: (option: AutocompleteOption) => void;
  label?: string;
  placeholder?: string;
  name: string;
  required?: boolean;
  isLoading?: boolean;
  error?: string;
  className?: string;
}

export const AutocompleteInput: React.FC<AutocompleteInputProps> = ({
  options,
  value,
  onChange,
  onSelect,
  label,
  placeholder,
  name,
  required = false,
  isLoading = false,
  error,
  className = '',
}) => {
  const [showOptions, setShowOptions] = useState(false);
  const inputRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (inputRef.current && !inputRef.current.contains(event.target as Node)) {
        setShowOptions(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="relative" ref={inputRef}>
      {label && (
        <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      
      <div className="relative">
        <input
          type="text"
          id={name}
          name={name}
          value={value}
          onChange={(e) => {
            onChange(e);
            setShowOptions(true);
          }}
          onFocus={() => setShowOptions(true)}
          placeholder={placeholder}
          className={`w-full px-3 py-2 border rounded-md shadow-sm
            focus:outline-none focus:ring-2 focus:ring-yellow-500 
            ${error ? 'border-red-500' : 'border-gray-300'}
            ${className}`}
        />
        
        {isLoading && (
          <div className="absolute right-3 top-2">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-yellow-500"></div>
          </div>
        )}
      </div>
      
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      {required && !value && <p className="mt-1 text-xs text-yellow-500">Required field</p>}
      
      {/* Dropdown Options */}
      {showOptions && options.length > 0 && (
        <ul className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
          {options.map((option) => (
            <li
              key={option.id}
              className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-sm"
              onClick={() => {
                onSelect(option);
                setShowOptions(false);
              }}
            >
              {option.label}
            </li>
          ))}
        </ul>
      )}
      
      {showOptions && options.length === 0 && value.trim() !== '' && !isLoading && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg p-4 text-sm text-gray-600">
          No matches found. Press Enter to create a new entry.
        </div>
      )}
    </div>
  );
};

export default AutocompleteInput;
