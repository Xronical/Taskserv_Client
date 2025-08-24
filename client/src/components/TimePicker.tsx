import React from 'react';

interface TimePickerProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const TimePicker: React.FC<TimePickerProps> = ({ 
  label, 
  error, 
  className = '', 
  ...props 
}) => {
  // Generate time options in 30-minute intervals
  const generateTimeOptions = () => {
    const options = [];
    
    for (let hour = 0; hour < 24; hour++) {
      const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
      const amPm = hour >= 12 ? 'PM' : 'AM';
      
      // Add hour:00
      options.push(
        <option key={`${hour}:00`} value={`${hour.toString().padStart(2, '0')}:00`}>
          {`${hour12}:00 ${amPm}`}
        </option>
      );
      
      // Add hour:30
      options.push(
        <option key={`${hour}:30`} value={`${hour.toString().padStart(2, '0')}:30`}>
          {`${hour12}:30 ${amPm}`}
        </option>
      );
    }
    
    return options;
  };

  return (
    <div className="mb-4">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}
      <select
        className={`
          w-full px-3 py-2 border rounded-md shadow-sm
          focus:outline-none focus:ring-2 focus:ring-yellow-500
          ${error ? 'border-red-500' : 'border-gray-300'}
          ${className}
        `}
        {...props}
      >
        {generateTimeOptions()}
      </select>
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
};

export default TimePicker;
