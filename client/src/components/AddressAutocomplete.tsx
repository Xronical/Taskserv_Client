import React, { useState, useEffect, useRef } from 'react';

interface GeocodingResult {
  formatted: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
  state_code?: string;
  street?: string;
  housenumber?: string;
}

interface GeocodingResponse {
  results: GeocodingResult[];
  query: {
    text: string;
    parsed?: {
      housenumber?: string;
      street?: string;
      expected_type?: string;
    };
  };
}

interface AddressDetails {
  fullAddress: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

interface AddressAutocompleteProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAddressSelect: (addressDetails: AddressDetails) => void;
  label?: string;
  placeholder?: string;
  name: string;
  required?: boolean;
  className?: string;
  apiKey: string;
  error?: string;
}

export const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({
  value,
  onChange,
  onAddressSelect,
  label,
  placeholder,
  name,
  required = false,
  className = '',
  apiKey,
  error,
}) => {
  const [showOptions, setShowOptions] = useState(false);
  const [suggestions, setSuggestions] = useState<GeocodingResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAddressSelected, setIsAddressSelected] = useState(false);
  const inputRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {    const handleClickOutside = (event: MouseEvent) => {
      if (inputRef.current && !inputRef.current.contains(event.target as Node)) {
        setShowOptions(false);
        setSuggestions([]);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  // Fetch address suggestions
  useEffect(() => {
    let isMounted = true;
    
    // Clear previous timeout if it exists
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Reset selections when input changes
    setIsAddressSelected(false);

    // Check if API key is provided
    if (!apiKey) {
      console.error('Geoapify API key is missing! Please check your configuration.');
      return;
    }

    // Only search if there's a value and it's at least 3 characters
    if (value && value.length >= 3) {
      setIsLoading(true);
      
      searchTimeoutRef.current = setTimeout(async () => {
        try {          const queryParams = new URLSearchParams({
            text: value,
            api_key: apiKey,
            limit: '10',
            format: 'json',
            lang: 'en',
            filter: 'countrycode:ca,us',
            fuzzyMatch: 'true',
            autocomplete: 'true'
          }).toString();

          const response = await fetch(
            `https://api.geoapify.com/v1/geocode/autocomplete?${queryParams}`
          );          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
          }          const data = await response.json();
          console.log('Raw API Response:', JSON.stringify(data, null, 2));
          const typedData = data as GeocodingResponse;          console.log('API Response:', {
            status: response.status,
            url: response.url,
            query: typedData.query,
            hasResults: Boolean(typedData.results),
            resultsLength: typedData.results?.length,
            fullData: typedData
          });          if (isMounted) {
            if (typedData.results && Array.isArray(typedData.results)) {
              console.log('Got suggestions:', typedData.results);
              setSuggestions(typedData.results);
              setShowOptions(!isAddressSelected && typedData.results.length > 0);
            } else {
              console.warn('No results array in response. Full response:', {
                status: response.status,
                url: response.url,
                data: typedData,
                raw: data
              });
              setSuggestions([]);
              setShowOptions(false);
            }
          }
        } catch (error) {
          console.error('Error fetching address suggestions:', error);
          if (isMounted) {
            setSuggestions([]);
          }
        } finally {
          if (isMounted) {
            setIsLoading(false);
          }
        }
      }, 500);
    } else {
      setSuggestions([]);
    }

    return () => {
      isMounted = false;
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [value, apiKey]);  const handleSuggestionSelect = (suggestion: GeocodingResult) => {
    // Ensure suggestion exists
    if (!suggestion) {
      console.error('Invalid suggestion data:', suggestion);
      return;
    }
    
    // Build street address from housenumber and street if address_line1 is not available
    const streetAddress = suggestion.address_line1 || 
      `${suggestion.housenumber || ''} ${suggestion.street || ''}`.trim();

    // Format the full address in the desired format
    const formattedAddress = [
      streetAddress,
      suggestion.city,
      `${suggestion.state_code || suggestion.state || ''}${suggestion.postcode ? ' ' + suggestion.postcode : ''}`,
      suggestion.country
    ].filter(Boolean).join(', ');

    const addressDetails: AddressDetails = {
      fullAddress: formattedAddress,
      streetAddress: streetAddress,
      city: suggestion.city || '',
      state: suggestion.state || suggestion.state_code || '',
      postalCode: suggestion.postcode || '',
      country: suggestion.country || ''
    };
    
    setIsAddressSelected(true);
    onAddressSelect(addressDetails);
    setShowOptions(false);
    setSuggestions([]);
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
          type="text"
          className={`w-full px-3 py-2 border ${error ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 ${className}`}          value={value}
          onChange={(e) => {
            onChange(e);
            const newValue = e.target.value;
            if (newValue.length >= 3) {
              setIsAddressSelected(false);
            } else {
              setShowOptions(false);
              setSuggestions([]);
            }
          }}
          placeholder={placeholder}
          name={name}
          id={name}
          required={required}
          autoComplete="off"
        />
        
        {isLoading && (
          <div className="absolute right-2 top-2">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-300 border-t-indigo-600"></div>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-1 text-sm text-red-500">{error}</p>
      )}
      
      {showOptions && suggestions.length > 0 && (
        <div className="absolute w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg z-10 max-h-60 overflow-auto">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              type="button"
              onClick={() => handleSuggestionSelect(suggestion)}              className="w-full px-4 py-2 text-left hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
            >
              {[
                suggestion.address_line1 || `${suggestion.housenumber || ''} ${suggestion.street || ''}`.trim(),
                suggestion.city,
                `${suggestion.state_code || suggestion.state || ''}${suggestion.postcode ? ' ' + suggestion.postcode : ''}`,
                suggestion.country
              ].filter(Boolean).join(', ')}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default AddressAutocomplete;
