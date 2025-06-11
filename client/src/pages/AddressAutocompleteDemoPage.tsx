import React, { useState } from 'react';
import { AddressAutocomplete } from '../components/AddressAutocomplete';
<<<<<<< HEAD
import { GOOGLE_PLACES_API_KEY as PLACES_API_KEY, AddressDetails } from '../utils/googlePlacesConfig';
=======
import { GEOAPIFY_API_KEY, AddressDetails } from '../utils/geoapifyConfig';
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
import { Card } from '../components/Card';
import ErrorBoundary from '../components/ErrorBoundary';

const AddressAutocompleteDemoPage: React.FC = () => {
  const [address, setAddress] = useState('');
<<<<<<< HEAD
  const [prePopulatedAddress, setPrePopulatedAddress] = useState('123 Main Street, New York, NY 10001, USA');
=======
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
  const [addressDetails, setAddressDetails] = useState<AddressDetails>({
    fullAddress: '',
    streetAddress: '',
    city: '',
    state: '',
    postalCode: '',
    country: ''
  });

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAddress(e.target.value);
  };
<<<<<<< HEAD

  const handlePrePopulatedAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPrePopulatedAddress(e.target.value);
  };
=======
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
  const handleAddressSelect = (details: AddressDetails) => {
    try {
      // Add defensive checks to ensure data is valid
      if (!details) {
        console.error('Invalid address details received:', details);
        return;
      }
      
      setAddressDetails(details);
      setAddress(details.fullAddress || '');
    } catch (error) {
      console.error('Error handling address selection:', error);
      // Show a fallback message or handle the error appropriately
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Address Autocomplete Demo</h1>
      
      <Card className="mb-6">
<<<<<<< HEAD
        <h2 className="text-lg font-medium mb-4">Test Address Autocomplete</h2>        <p className="text-gray-600 mb-4">
          Start typing an address below to see autocomplete suggestions from Google Places API.
=======
        <h2 className="text-lg font-medium mb-4">Test Address Autocomplete</h2>
        <p className="text-gray-600 mb-4">
          Start typing an address below to see autocomplete suggestions from Geoapify API.
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
          When you select an address, the fields below will be automatically populated.
        </p>
          <div className="mb-6">
          <ErrorBoundary>
            <AddressAutocomplete
              name="address"
              value={address}
              onChange={handleAddressChange}
              onAddressSelect={handleAddressSelect}
<<<<<<< HEAD
              apiKey={PLACES_API_KEY}
=======
              apiKey={GEOAPIFY_API_KEY}
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
              label="Address"
              placeholder="Start typing an address..."
            />
          </ErrorBoundary>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
            <input 
              type="text" 
              value={addressDetails.streetAddress} 
              readOnly 
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
            <input 
              type="text" 
              value={addressDetails.city} 
              readOnly 
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">State/Province</label>
            <input 
              type="text" 
              value={addressDetails.state} 
              readOnly 
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Postal Code</label>
            <input 
              type="text" 
              value={addressDetails.postalCode} 
              readOnly 
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
            <input 
              type="text" 
              value={addressDetails.country} 
              readOnly 
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-50"
            />
<<<<<<< HEAD
          </div>        </div>
      </Card>
      
      <Card className="mb-6">
        <h2 className="text-lg font-medium mb-4">Test Pre-populated Address (Fix Test)</h2>
        <p className="text-gray-600 mb-4">
          This tests the fix for the issue where pre-populated addresses would still show suggestions.
          The address below should NOT show suggestions when you click on it, since it's already a valid address.
        </p>
        <div className="mb-6">
          <ErrorBoundary>
            <AddressAutocomplete
              name="prePopulatedAddress"
              value={prePopulatedAddress}
              onChange={handlePrePopulatedAddressChange}
              onAddressSelect={(details) => {
                setPrePopulatedAddress(details.fullAddress || '');
              }}
              apiKey={PLACES_API_KEY}
              label="Pre-populated Address"
              placeholder="This field has a pre-set address..."
            />
          </ErrorBoundary>
        </div>
        <div className="text-sm text-gray-500">
          <p><strong>Expected behavior:</strong> When you click in this field, it should NOT show suggestions because it already contains a valid address.</p>
          <p><strong>Previous bug:</strong> It would show suggestions even for pre-populated addresses.</p>
=======
          </div>
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
        </div>
      </Card>
      
      <Card>
        <h2 className="text-lg font-medium mb-4">Instructions</h2>
        <div className="prose">
          <ol className="list-decimal pl-6 space-y-2">
            <li>Enter an address in the field above to see suggestions appear.</li>
            <li>Select one of the suggested addresses from the dropdown.</li>
            <li>Notice how all the address fields are automatically filled.</li>
            <li>This same functionality is now available in the New Job form and Job Details form.</li>
          </ol>
          
<<<<<<< HEAD
          <div className="mt-6 p-4 bg-blue-50 text-blue-800 rounded-md">            <p className="font-medium">Implementation Notes:</p>
            <p className="text-sm mt-2">
              The address autocomplete now uses the Google Places API. The API key is automatically 
              configured from your <code className="px-1 py-0.5 bg-blue-100 rounded">VITE_GOOGLE_MAPS_API_KEY</code> environment variable.
=======
          <div className="mt-6 p-4 bg-blue-50 text-blue-800 rounded-md">
            <p className="font-medium">Implementation Notes:</p>
            <p className="text-sm mt-2">
              The address autocomplete uses the Geoapify API. Make sure you've configured your API key in 
              <code className="px-1 py-0.5 bg-blue-100 rounded">src/utils/geoapifyConfig.ts</code>
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AddressAutocompleteDemoPage;
