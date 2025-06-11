import React, { useState, useEffect, useRef } from 'react';
<<<<<<< HEAD
import { googleMapsLoader } from '../utils/googleMapsLoader';
=======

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
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d

interface AddressDetails {
  fullAddress: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

<<<<<<< HEAD
interface PlacePrediction {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

=======
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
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
<<<<<<< HEAD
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
=======
  const [suggestions, setSuggestions] = useState<GeocodingResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAddressSelected, setIsAddressSelected] = useState(false);
  const inputRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {    const handleClickOutside = (event: MouseEvent) => {
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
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
<<<<<<< HEAD
  // Fetch address suggestions using Google Places Autocomplete
=======
  // Fetch address suggestions
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
  useEffect(() => {
    let isMounted = true;
    
    // Clear previous timeout if it exists
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

<<<<<<< HEAD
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
=======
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
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
              setSuggestions([]);
              setShowOptions(false);
            }
          }
<<<<<<< HEAD
        });
      }, 500);
    } else {
      setSuggestions([]);
      setIsLoading(false);
      setShowOptions(false);
=======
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
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
    }

    return () => {
      isMounted = false;
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
<<<<<<< HEAD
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
=======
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
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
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
<<<<<<< HEAD
          className={`w-full px-3 py-2 border ${error ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 ${className}`}
          value={value}          onChange={(e) => {
            setUserTyping(true);
            onChange(e);
            const newValue = e.target.value;
            if (newValue.length < 3) {
=======
          className={`w-full px-3 py-2 border ${error ? 'border-red-500' : 'border-gray-300'} rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 ${className}`}          value={value}
          onChange={(e) => {
            onChange(e);
            const newValue = e.target.value;
            if (newValue.length >= 3) {
              setIsAddressSelected(false);
            } else {
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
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
<<<<<<< HEAD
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
=======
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
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
            </button>
          ))}
        </div>
      )}
<<<<<<< HEAD
    </div>  );
};

// Default export for the component
=======
    </div>
  );
};

>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
export default AddressAutocomplete;
