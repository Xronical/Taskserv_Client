import React from 'react';

interface FallbackAddressInputProps {
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  error?: string;
}

const FallbackAddressInput: React.FC<FallbackAddressInputProps> = ({
  name,
  value,
  onChange,
  label,
  placeholder,
  required = false,
  className = '',
  error,
}) => {
  return (
    <div className="relative">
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
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full px-3 py-2 border rounded-md shadow-sm
            focus:outline-none focus:ring-2 focus:ring-yellow-500 
            ${error ? 'border-red-500' : 'border-gray-300'}
            ${className}`}
        />
      </div>
      
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      
      <div className="mt-1 text-xs text-yellow-600">
        <p>Address autocomplete is currently unavailable. You can still enter the address manually.</p>
      </div>
    </div>
  );
};

export default FallbackAddressInput;
