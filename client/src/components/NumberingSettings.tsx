import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';

interface NumberingSettingsData {
  useCodedJobIdentifiers: boolean;
  startingJobNumber: number;
}

const NumberingSettings: React.FC = () => {  const [formData, setFormData] = useState<NumberingSettingsData>({
    useCodedJobIdentifiers: false,
    startingJobNumber: 1
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // TODO: Fetch current numbering settings for jobs only
    const fetchSettings = async () => {
      try {
        setIsLoading(true);        // Placeholder for API call
        console.log('Fetching job numbering settings...');
        
        // TODO: Replace with actual API call to fetch company settings
        const response = await fetch('/api/companies/numbering-settings', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          setFormData({
            useCodedJobIdentifiers: data.useCodedJobIdentifiers || false,
            startingJobNumber: data.startingJobNumber || 1
          });
        } else {
          setFormData({
            useCodedJobIdentifiers: false,
            startingJobNumber: 1
          });
        }
      } catch (error) {
        console.error('Error fetching job numbering settings:', error);
        toast.error('Failed to load job numbering settings');
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, []);
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'startingJobNumber' ? parseInt(value) || 1 : value
    }));
  };

  const handleToggleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: checked
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);    try {
      // TODO: Replace with actual API call
      console.log('Saving job numbering settings:', formData);
      
      const response = await fetch('/api/companies/numbering-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        console.log(`Job numbering setting: ${formData.useCodedJobIdentifiers ? 'Using coded identifiers (X2K4JJ)' : 'Using sequential numbers (1,2,3)'}`);
        console.log(`Starting number: ${formData.startingJobNumber}`);
        toast.success('Job numbering settings saved successfully');
      } else {
        throw new Error('Failed to save settings');
      }
    } catch (error) {
      console.error('Error saving job numbering settings:', error);
      toast.error('Failed to save job numbering settings');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-6 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Numbering</h1>
        <p className="text-gray-600 mt-1">Set the serial numbers for your next job/lead/invoice/estimate.</p>
      </div>
      
      {isLoading ? (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400"></div>
            <span className="ml-2 text-gray-600">Loading settings...</span>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6">
          <div className="space-y-6">            {/* Job IDs Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job ID Format
              </label>
              <div className="flex items-center space-x-3">
                <select 
                  name="useCodedJobIdentifiers"
                  value={formData.useCodedJobIdentifiers ? "coded" : "sequential"}
                  onChange={(e) => handleToggleChange({
                    target: {
                      name: "useCodedJobIdentifiers",
                      checked: e.target.value === "coded"
                    }
                  } as React.ChangeEvent<HTMLInputElement>)}
                  className="block w-48 pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-yellow-500 focus:border-yellow-500 sm:text-sm rounded-md"
                >
                  <option value="sequential">Numerical</option>
                  <option value="coded">Alphanumerical</option>
                </select>
              </div>
              <div className="mt-2">
                <p className="text-sm text-gray-500">
                  {formData.useCodedJobIdentifiers 
                    ? "Job IDs will be alphanumerical codes" 
                    : "Job IDs will be sequential numbers"}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {formData.useCodedJobIdentifiers 
                    ? "Example: X2K4JJ, B7M9QP, D5N8RT..." 
                    : `Example: ${formData.startingJobNumber}, ${formData.startingJobNumber + 1}, ${formData.startingJobNumber + 2}...`}
                </p>
              </div>
            </div>

            {/* Starting Number Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Starting Number
              </label>
              <div className="flex items-center space-x-3">
                <input
                  type="number"
                  name="startingJobNumber"
                  value={formData.startingJobNumber}
                  onChange={handleInputChange}
                  min="1"
                  max="999999"
                  className="block w-32 pl-3 pr-3 py-2 text-base border border-gray-300 focus:outline-none focus:ring-yellow-500 focus:border-yellow-500 sm:text-sm rounded-md"
                />
              </div>
              <div className="mt-2">
                <p className="text-sm text-gray-500">
                  {formData.useCodedJobIdentifiers 
                    ? "The internal counter will start from this number to generate unique codes"
                    : "Job numbers will start from this number"}
                </p>
              </div>
            </div>

            {/* Preview Section */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Preview</h3>
              <div className="space-y-1">
                <p className="text-sm text-gray-600">Next job IDs will be:</p>
                <div className="flex space-x-2 text-sm font-mono">
                  {formData.useCodedJobIdentifiers ? (
                    <>
                      <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded">X2K4JJ</span>
                      <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded">B7M9QP</span>
                      <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded">D5N8RT</span>
                    </>
                  ) : (
                    <>
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">{formData.startingJobNumber}</span>
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">{formData.startingJobNumber + 1}</span>
                      <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">{formData.startingJobNumber + 2}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-yellow-400 hover:bg-yellow-500 text-black font-medium py-2 px-4 rounded-md transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default NumberingSettings;