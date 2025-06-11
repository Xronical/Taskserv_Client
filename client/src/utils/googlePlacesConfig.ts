// Google Places API configuration
export const GOOGLE_PLACES_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

// Google Places service functions
export const getPlacesAutocompleteApiUrl = () => {
  return 'https://maps.googleapis.com/maps/api/place/autocomplete/json';
};

export const getPlaceDetailsApiUrl = () => {
  return 'https://maps.googleapis.com/maps/api/place/details/json';
};

// Types
export interface AddressDetails {
  fullAddress: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface GooglePlacesPrediction {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
  types: string[];
}

export interface GooglePlacesResponse {
  predictions: GooglePlacesPrediction[];
  status: string;
}

export interface GooglePlaceDetails {
  result: {
    address_components: Array<{
      long_name: string;
      short_name: string;
      types: string[];
    }>;
    formatted_address: string;
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
    };
  };
  status: string;
}
