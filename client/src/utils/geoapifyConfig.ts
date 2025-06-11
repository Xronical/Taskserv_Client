// Geoapify API configuration
export const GEOAPIFY_API_KEY = '8a007142203047618d9ce936c7fe133c'; // Replace with your actual API key

// Geoapify service functions
export const getAddressAutocompleteApiUrl = () => {
  return 'https://api.geoapify.com/v1/geocode/search';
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
