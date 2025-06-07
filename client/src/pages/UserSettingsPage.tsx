import React, { useState, useEffect } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { DatePicker } from '../components/DatePicker';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { userAPI } from '../utils/apiConfig';
import { toastService } from '../utils/toast';
import { validatePhoneNumber } from '../utils/formatters';

// Types
interface UserFormData {
  profileImage: File | null;
  profileImageUrl: string;
  name: string;
  email: string;
  phone: string;
  phoneCountryCode: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  role: 'Admin' | 'Technician' | 'Dispatcher';
  assignToJobs: boolean;
  userType: string;
  trackLocation: boolean;
  isPublic: boolean;
  laborCostPerHour: number;
  jobTypes: string[];
  skills: string[];
  callMasking: boolean;
  twoFactorAuth: boolean;
  scheduleColor: string;
  notes: string;
  additionalPhoneNumbers: { id: string; number: string }[];
}

// Mock data for dropdowns
const JOB_TYPES = [
  { id: '1', name: 'Plumbing' },
  { id: '2', name: 'Electrical' },
  { id: '3', name: 'HVAC' },
  { id: '4', name: 'Handyman' },
  { id: '5', name: 'Cleaning' },
];

const SKILLS = [
  { id: '1', name: 'Keys' },
  { id: '2', name: 'Customer Service' },
  { id: '3', name: 'Heavy Lifting' },
  { id: '4', name: 'Carpentry' },
  { id: '5', name: 'Painting' },
];

const USER_TYPES = [
  { id: '1', name: 'Employee' },
  { id: '2', name: 'Contractor' },
  { id: '3', name: 'Temporary' },
];

const COLOR_OPTIONS = [
  '#3B82F6', // blue
  '#10B981', // green
  '#F59E0B', // yellow
  '#EF4444', // red
  '#8B5CF6', // purple
  '#EC4899', // pink
  '#6B7280', // gray
  '#000000', // black
];

const UserSettingsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showAdditionalPhoneModal, setShowAdditionalPhoneModal] = useState<boolean>(false);
  const [newPhoneNumber, setNewPhoneNumber] = useState<string>('');

  const { register, handleSubmit, control, reset, setValue, watch, formState: { errors } } = useForm<UserFormData>({
    defaultValues: {
      profileImage: null,
      profileImageUrl: '',
      name: '',
      email: '',
      phone: '',
      phoneCountryCode: '+1',
      address: '',
      city: '',
      state: '',
      zipCode: '',
      role: 'Technician',
      assignToJobs: true,
      userType: '1',
      trackLocation: false,
      isPublic: false,
      laborCostPerHour: 0,
      jobTypes: [],
      skills: [],
      callMasking: false,
      twoFactorAuth: false,
      scheduleColor: '#3B82F6',
      notes: '',
      additionalPhoneNumbers: [],
    }
  });

  const watchedImage = watch('profileImage');
  const watchedColor = watch('scheduleColor');  const { user: currentUser } = useAuth();
  // Fetch user data
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setLoading(true);
        
        // Check if the user has permission to view this profile
        // Only allow if it's the user's own profile or if they're an admin
        if (currentUser && (currentUser.id.toString() === id || currentUser.role === 'Admin')) {
          // Fetch user data from API
          const response = await userAPI.getById(id);
          const userData = response.data.data;
          
          if (userData) {
            // Format the user data for the form
            const formattedData = {
              profileImage: null,
              profileImageUrl: userData.profileImageUrl || '',
              name: userData.name || '',
              email: userData.email || '',
              phone: userData.phone || '',
              phoneCountryCode: userData.phoneCountryCode || '+1',
              address: userData.address || '',
              city: userData.city || '',
              state: userData.state || '',
              zipCode: userData.zipCode || '',
              role: userData.role || 'Technician',
              assignToJobs: userData.assignToJobs !== undefined ? userData.assignToJobs : true,
              userType: userData.userType || '1',
              trackLocation: userData.trackLocation !== undefined ? userData.trackLocation : false,
              isPublic: userData.isPublic !== undefined ? userData.isPublic : false,
              laborCostPerHour: userData.laborCostPerHour || 0,
              jobTypes: userData.jobTypes || [],
              skills: userData.skills || [],
              callMasking: userData.callMasking !== undefined ? userData.callMasking : false,
              twoFactorAuth: userData.twoFactorAuth !== undefined ? userData.twoFactorAuth : false,
              scheduleColor: userData.scheduleColor || '#3B82F6',
              notes: userData.notes || '',
              additionalPhoneNumbers: userData.additionalPhoneNumbers || [],
            };
            
            reset(formattedData);
            
            if (userData.profileImageUrl) {
              setImagePreview(userData.profileImageUrl);
            }
          }
          
          setLoading(false);
        } else {
          // Redirect to dashboard if not authorized
          history.push('/dashboard');
          toastService.error('You do not have permission to view this user profile');
          setLoading(false);
        }
      } catch (error) {
        console.error('Failed to fetch user data:', error);
        toastService.error('Failed to load user data. Please try again.');
        setLoading(false);
      }
    };

    // Call the function to fetch user data
    if (id) {
      fetchUserData();
    }
  }, [id, reset, history, currentUser]);

  // Handle image upload
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 24 * 1024 * 1024) {
        alert('File size should not exceed 24MB');
        return;
      }
      
      setValue('profileImage', file);
      
      // Create a preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };  // Handle form submission
  const onSubmit = async (data: UserFormData) => {
    setSaving(true);
    try {
      console.log('Form data to submit:', data);
      
      // Check if we have a profile image to upload
      const hasProfileImage = data.profileImage && data.profileImage instanceof File;
      
      if (hasProfileImage) {
        // Use FormData for file upload
        const formData = new FormData();
        
        // Append all form fields to FormData
        Object.keys(data).forEach((key) => {
          const value = data[key as keyof UserFormData];
          
          // Handle special cases like files and arrays
          if (key === 'profileImage' && value) {
            formData.append('profileImage', value as File);
          } else if (Array.isArray(value)) {
            value.forEach((item, index) => {
              if (typeof item === 'string') {
                formData.append(`${key}[${index}]`, item);
              } else {
                formData.append(`${key}[${index}]`, JSON.stringify(item));
              }
            });
          } else if (value !== null && value !== undefined) {
            formData.append(key, String(value));
          }
        });

        // Make the API call to update user with FormData
        await userAPI.updateUser(id, formData);
      } else {
        // Use JSON for regular updates (no file upload)
        const { profileImage, ...updateData } = data;
        
        // Clean up the data - convert empty strings to undefined for optional fields
        const cleanedData = {
          ...updateData,
          phone: updateData.phone?.trim() || undefined,
          address: updateData.address?.trim() || undefined,
          city: updateData.city?.trim() || undefined,
          state: updateData.state?.trim() || undefined,
          zipCode: updateData.zipCode?.trim() || undefined,
          notes: updateData.notes?.trim() || undefined
        };
        
        console.log('Sending cleaned data:', cleanedData);
        
        // Make the API call to update user with JSON
        await userAPI.updateUser(id, cleanedData);
      }
      
      toastService.success('User settings updated successfully!');
    } catch (error) {
      console.error('Error updating user:', error);
      toastService.error('Failed to update user settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Add a new phone number
  const handleAddPhone = () => {
    if (newPhoneNumber.trim()) {
      const currentPhones = watch('additionalPhoneNumbers') || [];
      setValue('additionalPhoneNumbers', [
        ...currentPhones, 
        { id: `new-${Date.now()}`, number: newPhoneNumber }
      ]);
      setNewPhoneNumber('');
      setShowAdditionalPhoneModal(false);
    }
  };

  // Remove a phone number
  const handleRemovePhone = (id: string) => {
    const currentPhones = watch('additionalPhoneNumbers') || [];
    setValue(
      'additionalPhoneNumbers', 
      currentPhones.filter(phone => phone.id !== id)
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }
  return (    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800">
            {currentUser?.id.toString() === id ? 'My Settings' : 'User Settings'}
          </h1>
          <p className="text-gray-600">
            {currentUser?.id.toString() === id 
              ? 'Manage your profile and preferences' 
              : `Manage user profile and preferences for ${watch('name')}`}
          </p>
        </div>
        <div className="flex space-x-4">
          <button
            onClick={() => history.goBack()}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <svg className="-ml-1 mr-2 h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
            Back
          </button>
        </div>
      </div>
      
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-lg shadow-sm">
        {/* Top Section - Profile Picture & Quick Settings */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex flex-wrap md:flex-nowrap gap-8">
            {/* Profile Picture Upload */}
            <div className="w-full md:w-1/4">
              <div className="flex flex-col items-center">
                <div className="relative mb-4">
                  <div className="w-32 h-32 rounded-full overflow-hidden bg-gray-100 border border-gray-200">
                    {imagePreview ? (
                      <img 
                        src={imagePreview} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400">
                        <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <input
                    type="file"
                    id="profileImage"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                  <label 
                    htmlFor="profileImage"
                    className="absolute bottom-0 right-0 bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center cursor-pointer hover:bg-blue-700"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                  </label>
                </div>
                <p className="text-xs text-gray-500 mb-1">Max. file size: 24MB</p>
                <p className="text-sm font-medium text-gray-700">{watch('name')}</p>
                <p className="text-xs text-gray-500">{watch('email')}</p>
              </div>
            </div>
            
            {/* Quick Settings */}
            <div className="w-full md:w-3/4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Track Location
                      </label>                      <Controller
                        name="trackLocation"
                        control={control}
                        render={({ field }: { field: { value: boolean, onChange: (value: boolean) => void } }) => (
                          <ToggleSwitch
                            checked={field.value}
                            onChange={field.onChange}
                          />
                        )}
                      />
                    </div>
                    <p className="text-xs text-gray-500">
                      Used for job assignments and location tracking on the map
                    </p>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Public Profile
                      </label>                      <Controller
                        name="isPublic"
                        control={control}
                        render={({ field }: { field: { value: boolean, onChange: (value: boolean) => void } }) => (
                          <ToggleSwitch
                            checked={field.value}
                            onChange={field.onChange}
                          />
                        )}
                      />
                    </div>
                    <p className="text-xs text-gray-500">
                      Allow clients to view profile information
                    </p>
                  </div>
                </div>
                
                <div>
                  <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <h3 className="text-sm font-medium mb-2">User Status</h3>
                    <div className="flex items-center">
                      <span className={`inline-block w-3 h-3 rounded-full 
                        ${watch('isPublic') ? 'bg-green-500' : 'bg-gray-400'} mr-2`}
                      ></span>
                      <span className="text-sm text-gray-700">
                        {watch('isPublic') ? 'Public Profile' : 'Private Profile'}
                      </span>
                    </div>
                    <div className="mt-2">
                      <p className="text-xs text-gray-500">
                        Profile visibility affects what information clients can see
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
          {/* Roles and Permissions */}
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-medium mb-4">Roles and Permissions</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role
              </label>
              <select
                {...register('role')}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                disabled={currentUser?.role !== 'Admin'}
              >
                <option value="Admin">Admin</option>
                <option value="Technician">Technician</option>
                <option value="Dispatcher">Dispatcher</option>
              </select>
              {currentUser?.role !== 'Admin' && (
                <p className="mt-1 text-xs text-gray-500">Only administrators can change user roles</p>
              )}
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="assignToJobs"
                {...register('assignToJobs')}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                disabled={currentUser?.role !== 'Admin' && currentUser?.id.toString() !== id}
              />
              <label htmlFor="assignToJobs" className="ml-2 block text-sm text-gray-700">
                Assign to jobs
              </label>
              
              {currentUser?.role === 'Admin' && (
                <a href="#" className="ml-auto text-sm text-blue-600 hover:text-blue-800">
                  Customize permissions
                </a>
              )}
            </div>
          </div>
        </div>
          {/* Pay and Skills */}
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-medium mb-4">Pay and Skills</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Labor Cost per Hour ($)
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 sm:text-sm">$</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  {...register('laborCostPerHour')}
                  className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-7 pr-12 sm:text-sm border-gray-300 rounded-md"
                  placeholder="0.00"
                  disabled={currentUser?.role !== 'Admin'}
                />
              </div>
              {currentUser?.role !== 'Admin' && (
                <p className="mt-1 text-xs text-gray-500">Only administrators can edit pay information</p>
              )}
            </div>
              <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Job Types
              </label>
              <div className="mt-1">
                <Controller
                  name="jobTypes"
                  control={control}
                  render={({ field }: { field: { value: string[], onChange: (value: string[]) => void } }) => (
                    <div className="flex flex-wrap gap-2">
                      {JOB_TYPES.map(type => (
                        <div key={type.id} className="flex items-center">
                          <input
                            id={`jobType-${type.id}`}
                            type="checkbox"
                            value={type.id}
                            checked={field.value.includes(type.id)}
                            onChange={e => {
                              if (currentUser?.role !== 'Admin' && currentUser?.id.toString() !== id) return;
                              const checked = e.target.checked;
                              const value = e.target.value;
                              field.onChange(
                                checked
                                  ? [...field.value, value]
                                  : field.value.filter((v: string) => v !== value)
                              );
                            }}
                            disabled={currentUser?.role !== 'Admin' && currentUser?.id.toString() !== id}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                          />
                          <label htmlFor={`jobType-${type.id}`} className="ml-2 mr-4 text-sm text-gray-700">
                            {type.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                />
              </div>
            </div>
              <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Skills
              </label>              <Controller
                name="skills"
                control={control}
                render={({ field }: { field: { value: string[], onChange: (value: string[]) => void } }) => (
                  <div className="flex flex-wrap gap-2 mt-1">
                    {SKILLS.map(skill => (
                      <div key={skill.id} className="flex items-center">
                        <input
                          id={`skill-${skill.id}`}
                          type="checkbox"
                          value={skill.id}
                          checked={field.value.includes(skill.id)}
                          onChange={e => {
                            if (currentUser?.role !== 'Admin' && currentUser?.id.toString() !== id) return;
                            const checked = e.target.checked;
                            const value = e.target.value;
                            field.onChange(
                              checked
                                ? [...field.value, value]
                                : field.value.filter((v: string) => v !== value)
                            );
                          }}
                          disabled={currentUser?.role !== 'Admin' && currentUser?.id.toString() !== id}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <label htmlFor={`skill-${skill.id}`} className="ml-2 mr-4 text-sm text-gray-700">
                          {skill.name}
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              />
              {(currentUser?.role !== 'Admin' && currentUser?.id.toString() !== id) && (
                <p className="mt-1 text-xs text-gray-500">You can only edit your own skills or those of users you manage</p>
              )}
            </div>
          </div>
        </div>
        
        {/* User Info */}
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-medium mb-4">User Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                User Type
              </label>
              <select
                {...register('userType')}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                {USER_TYPES.map(type => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                {...register('name', { required: 'Name is required' })}
                className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
              />
              {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                {...register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^\S+@\S+\.\S+$/,
                    message: 'Please enter a valid email'
                  }
                })}
                className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
              />
              {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number
              </label>
              <div className="mt-1 flex rounded-md shadow-sm">
                <select
                  {...register('phoneCountryCode')}
                  className="focus:ring-blue-500 focus:border-blue-500 inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm"
                >
                  <option value="+1">+1</option>
                  <option value="+44">+44</option>
                  <option value="+61">+61</option>
                  <option value="+91">+91</option>
                </select>                <input
                  type="tel"
                  {...register('phone', { 
                    validate: value => !value || validatePhoneNumber(value) || 'Please enter a valid phone number'
                  })}
                  className="focus:ring-blue-500 focus:border-blue-500 flex-1 block w-full rounded-none rounded-r-md sm:text-sm border-gray-300"
                  placeholder="555-123-4567"
                />
              </div>
              {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Home Address
              </label>
              <input
                type="text"
                {...register('address')}
                className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                placeholder="Street Address"
              />
            </div>
            
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  City
                </label>
                <input
                  type="text"
                  {...register('city')}
                  className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  State
                </label>
                <input
                  type="text"
                  {...register('state')}
                  className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ZIP Code
                </label>
                <input
                  type="text"
                  {...register('zipCode')}
                  className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Additional Phone Numbers
              </label>              <div className="mt-1">
                {watch('additionalPhoneNumbers')?.length > 0 ? (
                  <div className="space-y-2">
                    {watch('additionalPhoneNumbers').map((phone: { id: string, number: string }) => (
                      <div key={phone.id} className="flex items-center justify-between bg-gray-50 p-2 rounded-md">
                        <span className="text-sm">{phone.number}</span>
                        <button 
                          type="button"
                          onClick={() => handleRemovePhone(phone.id)}
                          className="text-red-500 hover:text-red-600"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No additional phone numbers</p>
                )}
                
                <button
                  type="button"
                  onClick={() => setShowAdditionalPhoneModal(true)}
                  className="mt-2 inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Add Phone Number
                </button>
                
                {showAdditionalPhoneModal && (
                  <div className="fixed inset-0 z-10 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
                    <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                      <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true"></div>
                      <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                      <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6">
                        <div>
                          <h3 className="text-lg font-medium text-gray-900 mb-3">Add Phone Number</h3>
                          <div className="mb-4">
                            <label htmlFor="newPhoneNumber" className="block text-sm font-medium text-gray-700 mb-1">
                              Phone Number
                            </label>
                            <input
                              type="tel"
                              id="newPhoneNumber"
                              value={newPhoneNumber}
                              onChange={(e) => setNewPhoneNumber(e.target.value)}
                              className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                              placeholder="555-123-4567"
                            />
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setShowAdditionalPhoneModal(false)}
                              className="mr-3 inline-flex justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleAddPhone}
                              className="inline-flex justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Call Masking
                </label>                  <Controller
                  name="callMasking"
                  control={control}
                  render={({ field }: { field: { value: boolean, onChange: (value: boolean) => void } }) => (
                    <ToggleSwitch
                      checked={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>
              <p className="text-xs text-gray-500">
                Hide your phone number when calling clients
              </p>
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Two-Factor Authentication
                </label>                  <Controller
                  name="twoFactorAuth"
                  control={control}
                  render={({ field }: { field: { value: boolean, onChange: (value: boolean) => void } }) => (
                    <ToggleSwitch
                      checked={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </div>
              <p className="text-xs text-gray-500">
                Require verification code when logging in
              </p>
            </div>
          </div>
        </div>
        
        {/* Customization */}
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-medium mb-4">Customization</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Schedule Color
              </label>
              <div className="grid grid-cols-8 gap-2">
                {COLOR_OPTIONS.map((color) => (
                  <div 
                    key={color} 
                    onClick={() => setValue('scheduleColor', color)}
                    className={`w-8 h-8 rounded-full cursor-pointer flex items-center justify-center ${
                      watchedColor === color ? 'ring-2 ring-offset-2 ring-blue-500' : ''
                    }`}
                    style={{ backgroundColor: color }}
                  >
                    {watchedColor === color && (
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                ))}
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Internal Notes
              </label>
              <textarea
                {...register('notes')}
                rows={4}
                className="mt-1 focus:ring-blue-500 focus:border-blue-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md"
                placeholder="Add any relevant notes about this user..."
              ></textarea>
            </div>
          </div>
        </div>
        
        {/* Save Button */}
        <div className="p-6 flex justify-end">
          <Button
            type="submit"
            variant="primary"
            disabled={saving}
            className="flex items-center px-6"
          >
            {saving && <LoadingSpinner size="sm" className="mr-2" />}
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
};

export default UserSettingsPage;
