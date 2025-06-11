import React, { useState, useEffect, useRef } from 'react';
import { googleMapsLoader } from '../utils/googleMapsLoader';

interface AddressDetails {
  fullAddress: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

interface PlacePrediction {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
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
  const [suggestions, setSuggestions] = useState<PlacePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAddressSelected, setIsAddressSelected] = useState(false);
  const [placesService, setPlacesService] = useState<google.maps.places.PlacesService | null>(null);
  const [autocompleteService, setAutocompleteService] = useState<google.maps.places.AutocompleteService | null>(null);
  const [lastSelectedValue, setLastSelectedValue] = useState<string>('');
  const [userTyping, setUserTyping] = useState(false);
  const inputRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Initialize Google Places API
  useEffect(() => {
    const initializeGooglePlaces = async () => {
      try {
        await googleMapsLoader.load(apiKey, ['places']);
        
        if (window.google?.maps?.places) {
          // Create a hidden div for PlacesService
          const mapDiv = document.createElement('div');
          const map = new google.maps.Map(mapDiv);
          
          setPlacesService(new google.maps.places.PlacesService(map));
          setAutocompleteService(new google.maps.places.AutocompleteService());
        }
      } catch (error) {
        console.error('Failed to initialize Google Places:', error);
      }
    };

    initializeGooglePlaces();
  }, [apiKey]);

  // Handle initial value and track if it's a pre-selected address
  useEffect(() => {
    if (value && !userTyping) {
      // If we have a value that wasn't set by user typing, consider it selected
      setIsAddressSelected(true);
      setLastSelectedValue(value);
    } else if (!value) {
      // If value is empty, reset the selected state
      setIsAddressSelected(false);
      setLastSelectedValue('');
    }
  }, [value, userTyping]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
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
  // Fetch address suggestions using Google Places Autocomplete
  useEffect(() => {
    let isMounted = true;
    
    // Clear previous timeout if it exists
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Only reset selection if the user is actively typing and the value changed from the last selected
    if (userTyping && value !== lastSelectedValue) {
      setIsAddressSelected(false);
    }

    // Check if autocomplete service is available
    if (!autocompleteService) {
      return;
    }

    // Only search if there's a value, it's at least 3 characters, and it's not already selected
    if (value && value.length >= 3 && !isAddressSelected && userTyping) {
      setIsLoading(true);
      
      searchTimeoutRef.current = setTimeout(() => {
        const request: google.maps.places.AutocompletionRequest = {
          input: value,
          types: ['address'],
          componentRestrictions: { country: ['us', 'ca'] }, // Restrict to US and Canada
        };

        autocompleteService.getPlacePredictions(request, (predictions, status) => {
          if (isMounted) {
            setIsLoading(false);
            
            if (status === google.maps.places.PlacesServiceStatus.OK && predictions) {
              const mappedPredictions: PlacePrediction[] = predictions.map(prediction => ({
                description: prediction.description,
                place_id: prediction.place_id,
                structured_formatting: prediction.structured_formatting
              }));
              
              setSuggestions(mappedPredictions);
              setShowOptions(mappedPredictions.length > 0);
            } else {
              setSuggestions([]);
              setShowOptions(false);
            }
          }
        });
      }, 500);
    } else {
      setSuggestions([]);
      setIsLoading(false);
      setShowOptions(false);
    }

    return () => {
      isMounted = false;
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [value, autocompleteService, isAddressSelected, userTyping, lastSelectedValue]);

  const handleSuggestionSelect = (suggestion: PlacePrediction) => {
    if (!placesService || !suggestion.place_id) {
      console.error('PlacesService not available or invalid place_id');
      return;
    }

    const request: google.maps.places.PlaceDetailsRequest = {
      placeId: suggestion.place_id,
      fields: ['address_components', 'formatted_address', 'geometry']
    };

    placesService.getDetails(request, (place, status) => {
      if (status === google.maps.places.PlacesServiceStatus.OK && place) {
        const addressComponents = place.address_components || [];
        
        // Extract address components
        let streetNumber = '';
        let route = '';
        let city = '';
        let state = '';
        let postalCode = '';
        let country = '';

        addressComponents.forEach(component => {
          const types = component.types;
          
          if (types.includes('street_number')) {
            streetNumber = component.long_name;
          } else if (types.includes('route')) {
            route = component.long_name;
          } else if (types.includes('locality')) {
            city = component.long_name;
          } else if (types.includes('administrative_area_level_1')) {
            state = component.short_name;
          } else if (types.includes('postal_code')) {
            postalCode = component.long_name;
          } else if (types.includes('country')) {
            country = component.long_name;
          }
        });

        const streetAddress = `${streetNumber} ${route}`.trim();
        
        const addressDetails: AddressDetails = {
          fullAddress: place.formatted_address || suggestion.description,
          streetAddress: streetAddress,
          city: city,
          state: state,
          postalCode: postalCode,
          country: country
        };
          setIsAddressSelected(true);
        setLastSelectedValue(place.formatted_address || suggestion.description);
        setUserTyping(false);
        onAddressSelect(addressDetails);
        setShowOptions(false);
        setSuggestions([]);
      } else {
        console.error('Failed to get place details:', status);
      }
    });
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
          className={`w-full px-3 py-2 border ${error ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 ${className}`}
          value={value}          onChange={(e) => {
            setUserTyping(true);
            onChange(e);
            const newValue = e.target.value;
            if (newValue.length < 3) {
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
              key={suggestion.place_id}
              type="button"
              onClick={() => handleSuggestionSelect(suggestion)}
              className="w-full px-4 py-2 text-left hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
            >
              <div className="flex flex-col">
                <span className="font-medium text-gray-900">
                  {suggestion.structured_formatting.main_text}
                </span>
                <span className="text-sm text-gray-500">
                  {suggestion.structured_formatting.secondary_text}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>  );
};

// Default export for the component
export default AddressAutocomplete;
