import React from 'react';
import { Input } from './Input';
import { Button } from './Button';
import AddressAutocomplete from './AddressAutocomplete';
import { AddressDetails } from '../utils/googlePlacesConfig';

interface ClientFormProps {
  formData: {
    firstName: string;
    lastName: string;
    companyName: string;
    phone: string;
    phoneExt: string;
    secondaryPhone: string;
    secondaryPhoneExt: string;
    email: string;
    adSource: string;
    allowBilling: boolean;
    address: string;
    unit: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
    mapLocation?: string;
  };
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onCheckboxChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  onClear: () => void;
  isEditing?: boolean;
  onAddressSelect?: (addressDetails: AddressDetails) => void;
  apiKey?: string;
}

const ClientForm: React.FC<ClientFormProps> = ({ formData, onChange, onCheckboxChange, onSubmit, onCancel, onClear, isEditing, onAddressSelect, apiKey }) => {
  return (
    <form onSubmit={onSubmit} className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                First Name*
              </label>
              <Input
                name="firstName"
                value={formData.firstName}
                onChange={onChange}
                required
                placeholder="First name"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Last Name*
              </label>
              <Input
                name="lastName"
                value={formData.lastName}
                onChange={onChange}
                required
                placeholder="Last name"
                className="w-full"
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company Name
            </label>
            <Input
              name="companyName"
              value={formData.companyName}
              onChange={onChange}
              placeholder="Company name"
              className="w-full"
            />
          </div>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone*
              </label>
              <Input
                name="phone"
                value={formData.phone}
                onChange={onChange}
                required
                placeholder="Phone"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ext
              </label>
              <Input
                name="phoneExt"
                value={formData.phoneExt}
                onChange={onChange}
                placeholder="Ext"
                className="w-full"
              />
            </div>
          </div>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Secondary Phone
              </label>
              <Input
                name="secondaryPhone"
                value={formData.secondaryPhone}
                onChange={onChange}
                placeholder="Secondary phone"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ext
              </label>
              <Input
                name="secondaryPhoneExt"
                value={formData.secondaryPhoneExt}
                onChange={onChange}
                placeholder="Ext"
                className="w-full"
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <Input
              type="email"
              name="email"
              value={formData.email}
              onChange={onChange}
              placeholder="Email"
              className="w-full"
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ad Source
            </label>
            <Input
              name="adSource"
              value={formData.adSource}
              onChange={onChange}
              placeholder="Ad source"
              className="w-full"
            />
          </div>
          <div className="mb-4 flex items-center">
            <input
              type="checkbox"
              id="allowBilling"
              name="allowBilling"
              checked={formData.allowBilling}
              onChange={onCheckboxChange}
              className="mr-2"
            />
            <label
              htmlFor="allowBilling"
              className="text-sm font-medium text-gray-700"
            >
              Allow Billing
            </label>
          </div>
        </div>        <div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Address
            </label>
            {apiKey && onAddressSelect ? (
              <AddressAutocomplete
                name="address"
                value={formData.address}
                onChange={onChange}
                onAddressSelect={onAddressSelect}
                apiKey={apiKey}
                placeholder="Start typing address..."
                className="w-full"
              />
            ) : (
              <Input
                name="address"
                value={formData.address}
                onChange={onChange}
                placeholder="Street address"
                className="w-full"
              />
            )}
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Unit
            </label>
            <Input
              name="unit"
              value={formData.unit}
              onChange={onChange}
              placeholder="Unit/Apt/Suite"
              className="w-full"
            />
          </div>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                City
              </label>
              <Input
                name="city"
                value={formData.city}
                onChange={onChange}
                placeholder="City"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Region
              </label>
              <Input
                name="region"
                value={formData.region}
                onChange={onChange}
                placeholder="Region/State"
                className="w-full"
              />
            </div>
          </div>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Postal Code
              </label>
              <Input
                name="postalCode"
                value={formData.postalCode}
                onChange={onChange}
                placeholder="Postal code"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Country
              </label>
              <Input
                name="country"
                value={formData.country}
                onChange={onChange}
                placeholder="Country"
                className="w-full"
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Map
            </label>
            <div className="w-full h-32 bg-gray-100 border border-gray-300 rounded flex items-center justify-center text-gray-400">
              Map Placeholder
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-col md:flex-row justify-end space-y-2 md:space-y-0 md:space-x-3 mt-6">
        <Button
          variant="secondary"
          type="button"
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          type="button"
          onClick={onClear}
        >
          Clear
        </Button>
        <Button type="submit">
          {isEditing ? 'Update Client' : 'Save Client'}
        </Button>
      </div>
    </form>
  );
};

export default ClientForm;
