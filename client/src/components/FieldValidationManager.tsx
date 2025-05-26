import React, { useState, useEffect } from 'react';
import { Card } from './Card';
import { ToggleSwitch } from './ToggleSwitch';
import { Button } from './Button';
import { api } from '../utils/apiConfig';
import { toastService } from '../utils/toast';

interface ValidationField {
  id: number;
  fieldId: string;
  label: string;
  isRequired: boolean;
}

const defaultFields = [
  { fieldId: 'firstName', label: 'First Name Required?', isRequired: true },
  { fieldId: 'lastName', label: 'Last Name Required?', isRequired: false },
  { fieldId: 'companyName', label: 'Client Company Name Required?', isRequired: false },
  { fieldId: 'primaryPhone', label: 'Primary Phone Required?', isRequired: false },
  { fieldId: 'emailAddress', label: 'Email Address Required?', isRequired: false },
  { fieldId: 'secondaryPhone', label: 'Secondary Phone Required?', isRequired: false },
  { fieldId: 'externalCompany', label: 'External Company or Ad Group Required?', isRequired: false },
  { fieldId: 'paymentApproval', label: 'Payment Approval # Required?', isRequired: false },
  { fieldId: 'parts', label: 'Parts Required?', isRequired: false },
  { fieldId: 'total', label: 'Total Required?', isRequired: false },
  { fieldId: 'clientAddress', label: 'Client Address Required', isRequired: true },
  { fieldId: 'jobAddress', label: 'Job Address Required', isRequired: true },
  { fieldId: 'jobType', label: 'Job Type Required', isRequired: true }
];

const FieldValidationManager: React.FC = () => {
  const [validationFields, setValidationFields] = useState<ValidationField[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);

  useEffect(() => {
    loadValidationSettings();
  }, []);

  const loadValidationSettings = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/settings/field-validation');
      if (response.data.length === 0) {
        // If no settings exist, use defaults
        setValidationFields(defaultFields.map((field, index) => ({ ...field, id: index + 1 })));
      } else {
        setValidationFields(response.data);
      }
    } catch (error) {
      console.error('Error loading validation settings:', error);
      toastService.error('Failed to load validation settings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = (fieldId: string) => {
    setValidationFields(fields =>
      fields.map(field =>
        field.fieldId === fieldId
          ? { ...field, isRequired: !field.isRequired }
          : field
      )
    );
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await api.put('/settings/field-validation', { fields: validationFields });
      setShowSuccessMessage(true);
      toastService.success('Settings saved successfully');
      setTimeout(() => setShowSuccessMessage(false), 3000);
    } catch (error) {
      console.error('Error saving validation settings:', error);
      toastService.error('Failed to save settings');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestoreDefaults = async () => {
    setIsSubmitting(true);
    try {
      const response = await api.post('/settings/field-validation/reset');
      setValidationFields(response.data);
      toastService.success('Default settings restored');
    } catch (error) {
      console.error('Error restoring default settings:', error);
      toastService.error('Failed to restore default settings');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  return (
    <div className="w-full m-0 p-0">
      <div className="bg-gray-50 p-0 m-0 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 px-4 sm:px-6 py-4">
          <div className="lg:col-span-2 w-full">
            <Card>
              <div className="space-y-6">
                <div className="border-b border-gray-200 pb-4">
                  <h2 className="text-xl font-semibold flex items-center space-x-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <span>Field Validation Settings</span>
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Configure which fields are required during job creation
                  </p>
                </div>

                <div className="space-y-4">
                  {validationFields
                    .filter(field => 
                      !field.fieldId.includes('Address') && 
                      !field.fieldId.includes('Type')
                    )
                    .map(field => (
                    <div key={field.fieldId} className="flex items-center justify-between py-3 border-b border-gray-100">
                      <span className="text-sm font-medium text-gray-700">{field.label}</span>
                      <ToggleSwitch
                        checked={field.isRequired}
                        onChange={() => handleToggle(field.fieldId)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
          
          <div className="lg:col-span-1">
            <Card>
              <div className="space-y-6">
                <div className="border-b border-gray-200 pb-4">
                  <h2 className="text-lg font-semibold">Location Requirements</h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Address and location validation settings
                  </p>
                </div>
                
                <div className="space-y-4">
                  {validationFields
                    .filter(field => 
                      field.fieldId.includes('Address') || 
                      field.fieldId.includes('Type')
                    )
                    .map(field => (
                    <div key={field.fieldId} className="flex items-center justify-between py-3 border-b border-gray-100">
                      <span className="text-sm font-medium text-gray-700">{field.label}</span>
                      <ToggleSwitch
                        checked={field.isRequired}
                        onChange={() => handleToggle(field.fieldId)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </div>        
        {showSuccessMessage && (
          <div className="bg-green-50 border border-green-200 rounded-md p-4 mx-4 sm:mx-6 my-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-green-800">
                  All validation settings saved successfully
                </p>
              </div>
            </div>
          </div>
        )}
        
        {/* Sticky Save Button */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg p-4 z-10 w-full m-0">
          <div className="flex justify-between px-4 sm:px-6 w-full">
            <Button
              type="button"
              variant="secondary"
              onClick={handleRestoreDefaults}
              disabled={isSubmitting}
            >
              Restore Default Settings
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="px-6"
            >
              {isSubmitting ? (
                <div className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </div>
              ) : 'Save Changes'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FieldValidationManager;
