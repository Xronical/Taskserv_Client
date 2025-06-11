import React, { useState, useEffect, useRef, useCallback } from 'react';

// Debounce function to limit API calls
const debounce = (func: Function, wait: number) => {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: any[]) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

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
  showAllOnFocus?: boolean; // Prop to show all options on focus even without typing
  debounceMs?: number; // Milliseconds to debounce the onChange handler
  allowCreation?: boolean; // Whether to allow creating a new item if not found
  onCreateNew?: (value: string) => void; // Callback when creating a new item
  onToggleDropdown?: () => void; // Callback when dropdown is toggled
  showDropdownOnlyWhenTyping?: boolean; // Only show dropdown when user is typing
}

const AutocompleteInput: React.FC<AutocompleteInputProps> = ({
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
  showAllOnFocus = true, // Default to true for better UX
  debounceMs = 300, // Default debounce of 300ms
  allowCreation = true, // Allow creating new items by default
  onCreateNew,
  onToggleDropdown,
  showDropdownOnlyWhenTyping = false, // Default to false for backward compatibility
}) => {
  const [showOptions, setShowOptions] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [searchTerm, setSearchTerm] = useState('');
  const inputRef = useRef<HTMLDivElement>(null);
  const inputElementRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLUListElement>(null);
  
  // Update search term when value changes
  useEffect(() => {
    setSearchTerm(value);
  }, [value]);

  // Create debounced onChange handler
  const debouncedOnChange = useCallback(
    debounce((e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(e);
    }, debounceMs),
    [onChange, debounceMs]
  );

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

  // Scroll to highlighted item in dropdown
  useEffect(() => {
    if (highlightedIndex >= 0 && dropdownRef.current) {
      const highlightedElement = dropdownRef.current.children[highlightedIndex] as HTMLElement;
      if (highlightedElement) {
        highlightedElement.scrollIntoView({
          block: 'nearest',
          behavior: 'smooth'
        });
      }
    }
  }, [highlightedIndex]);
  // Handle keyboard navigation in dropdown
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // If options are shown, handle keyboard navigation
    if (showOptions) {
      // Down arrow
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (options.length > 0) {
          setHighlightedIndex(prev => 
            prev < options.length - 1 ? prev + 1 : 0
          );
        }
      }
      
      // Up arrow
      else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (options.length > 0) {
          setHighlightedIndex(prev => 
            prev > 0 ? prev - 1 : options.length - 1
          );
        }
      }
      
      // Enter key
      else if (e.key === 'Enter') {
        e.preventDefault();
        
        if (options.length > 0 && highlightedIndex >= 0) {
          // Select highlighted option
          console.log("Selecting option via keyboard:", options[highlightedIndex]);
          onSelect(options[highlightedIndex]);
          setShowOptions(false);
          setHighlightedIndex(-1);
        } else if (allowCreation && value.trim() && onCreateNew) {
          // Create new option if allowed and callback exists
          onCreateNew(value.trim());
          setShowOptions(false);
        }
      }
    }
    
    // Always handle Escape key to close the dropdown
    if (e.key === 'Escape') {
      e.preventDefault();
      setShowOptions(false);
      setHighlightedIndex(-1);
    }
    
    // Show options when pressing down key if dropdown is closed
    if (e.key === 'ArrowDown' && !showOptions) {
      e.preventDefault();
      setShowOptions(true);
      if (options.length > 0) {
        setHighlightedIndex(0);
      }
    }
  };  // Toggle dropdown visibility
  const toggleDropdown = () => {
    // If onToggleDropdown prop exists, call it
    if (onToggleDropdown) {
      onToggleDropdown();
    }

    // If showDropdownOnlyWhenTyping is true and there's no search term,
    // don't open the dropdown when clicking the toggle button
    if (showDropdownOnlyWhenTyping && !searchTerm && !showOptions) {
      // Just focus the input but don't show options
      if (inputElementRef.current) {
        inputElementRef.current.focus();
      }
      return;
    }

    if (!showOptions) {
      setShowOptions(true);
      if (options.length > 0) {
        setHighlightedIndex(0);
      }
    } else {
      setShowOptions(false);
      setHighlightedIndex(-1);
    }
    
    if (!showOptions && inputElementRef.current) {
      inputElementRef.current.focus();
    }
  };

  // Highlight matching text in option labels
  const highlightMatch = (text: string, query: string): React.ReactNode => {
    if (!query.trim()) return text;
    
    try {
      const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      const parts = text.split(regex);
      
      return parts.map((part, i) => 
        regex.test(part) ? <mark key={i} className="bg-yellow-200 font-medium">{part}</mark> : part
      );
    } catch (e) {
      return text;
    }
  };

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
          ref={inputElementRef}
          type="text"
          id={name}
          name={name}          value={value}          
          onChange={(e) => {
            // Update search term for highlighting
            setSearchTerm(e.target.value);
            
            // Call the original onChange handler immediately
            onChange(e);
            
            // Show options dropdown and reset highlight
            setShowOptions(true);
            setHighlightedIndex(-1);
          }}onFocus={() => {
            // Only show options on focus if showDropdownOnlyWhenTyping is false
            if (showAllOnFocus && !showDropdownOnlyWhenTyping) {
              setShowOptions(true);
              // If no search term but we have options, show them all
              if (!searchTerm && options.length > 0) {
                setHighlightedIndex(0);
              }
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`w-full px-3 py-2 border rounded-md shadow-sm
            focus:outline-none focus:ring-2 focus:ring-blue-500 
            ${error ? 'border-red-500' : 'border-gray-300'}
            ${className}`}
          autoComplete="off" // Prevent browser autocomplete from interfering
          aria-expanded={showOptions}
          aria-autocomplete="list"
          aria-controls={`${name}-dropdown`}
          aria-activedescendant={highlightedIndex >= 0 ? `${name}-option-${highlightedIndex}` : undefined}
        />
        
        {/* Dropdown toggle button */}
        <button
          type="button"
          tabIndex={-1}
          className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-gray-700"
          onClick={toggleDropdown}
          aria-label="Toggle dropdown"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
        
        {isLoading && (
          <div className="absolute right-10 top-2.5">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
          </div>
        )}
      </div>
      
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      {required && !value && <p className="mt-1 text-xs text-blue-500">Required field</p>}
        {/* Dropdown Options */}
      {showOptions && (
        <ul 
          id={`${name}-dropdown`}
          ref={dropdownRef}
          className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto"
          role="listbox"
        >
          {options.length > 0 ? (
            options.map((option, index) => (              <li
                id={`${name}-option-${index}`}
                key={option.id}
                className={`px-4 py-2 cursor-pointer text-sm ${
                  index === highlightedIndex ? 'bg-blue-100 text-blue-800' : 'hover:bg-gray-100'
                }`}
                onClick={() => {
                  console.log("Option selected:", option);
                  onSelect(option);
                  setShowOptions(false);
                  setHighlightedIndex(-1);
                }}
                onMouseEnter={() => setHighlightedIndex(index)}
                role="option"
                aria-selected={index === highlightedIndex}
              >
                {highlightMatch(option.label, searchTerm)}
              </li>
            ))
          ) : (
            <li className="px-4 py-3 text-sm text-gray-500">
              {value.trim() !== '' && !isLoading ? (
                <div className="flex flex-col">
                  <span>No matches found.</span>
                  {allowCreation && onCreateNew && (
                    <button 
                      onClick={() => {
                        if (onCreateNew) onCreateNew(value);
                        setShowOptions(false);
                      }}
                      className="mt-2 text-blue-600 hover:text-blue-800 text-left font-medium"
                    >
                      + Create new client "{value}"
                    </button>
                  )}
                </div>              ) : (
                isLoading ? 'Searching...' : value.trim() ? 'Type more to search...' : 'Type to search for clients'
              )}
            </li>
          )}
        </ul>
      )}
    </div>
  );
};

export default AutocompleteInput;
