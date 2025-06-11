import React, { useState, useEffect } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { DatePicker } from '../components/DatePicker';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
<<<<<<< HEAD
import { userAPI, jobTypeAPI } from '../utils/apiConfig';
=======
import { userAPI } from '../utils/apiConfig';
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
import { toastService } from '../utils/toast';
import { validatePhoneNumber } from '../utils/formatters';

// Types
<<<<<<< HEAD
interface JobType {
  id: number;
  name: string;
  duration: number;
  displayOrder: number;
  isActive: boolean;
}

=======
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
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
<<<<<<< HEAD
  zipCode: string;  role: 'Admin' | 'Technician' | 'Dispatcher';
  assignToJobs: boolean;
  trackLocation: boolean;
  laborCostPerHour: number;
  jobTypes: string[];
=======
  zipCode: string;
  role: 'Admin' | 'Technician' | 'Dispatcher';
  assignToJobs: boolean;
  userType: string;
  trackLocation: boolean;
  isPublic: boolean;
  laborCostPerHour: number;
  jobTypes: string[];
  skills: string[];
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
  callMasking: boolean;
  twoFactorAuth: boolean;
  scheduleColor: string;
  notes: string;
  additionalPhoneNumbers: { id: string; number: string }[];
}

// Mock data for dropdowns
<<<<<<< HEAD

const COLOR_OPTIONS = [
  { color: '#3B82F6', name: 'Blue' },
  { color: '#10B981', name: 'Green' },
  { color: '#F59E0B', name: 'Amber' },
  { color: '#EF4444', name: 'Red' },
  { color: '#8B5CF6', name: 'Purple' },
  { color: '#EC4899', name: 'Pink' },
  { color: '#06B6D4', name: 'Cyan' },
  { color: '#84CC16', name: 'Lime' },
  { color: '#F97316', name: 'Orange' },
  { color: '#6366F1', name: 'Indigo' },
  { color: '#6B7280', name: 'Gray' },
  { color: '#1F2937', name: 'Dark Gray' },
=======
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
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
];

const UserSettingsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const history = useHistory();
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showAdditionalPhoneModal, setShowAdditionalPhoneModal] = useState<boolean>(false);
  const [newPhoneNumber, setNewPhoneNumber] = useState<string>('');
<<<<<<< HEAD
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
=======

>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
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
<<<<<<< HEAD
      zipCode: '',      role: 'Technician',
      assignToJobs: true,
      trackLocation: false,
      laborCostPerHour: 0,
      jobTypes: [],
=======
      zipCode: '',
      role: 'Technician',
      assignToJobs: true,
      userType: '1',
      trackLocation: false,
      isPublic: false,
      laborCostPerHour: 0,
      jobTypes: [],
      skills: [],
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
      callMasking: false,
      twoFactorAuth: false,
      scheduleColor: '#3B82F6',
      notes: '',
      additionalPhoneNumbers: [],
    }
  });

  const watchedImage = watch('profileImage');
<<<<<<< HEAD
  const watchedColor = watch('scheduleColor');  const { user: currentUser, updateUser } = useAuth();

  // Fetch job types
  const fetchJobTypes = async () => {
    try {
      const response = await jobTypeAPI.getAll();
      if (response.data && response.data.status === 'success') {
        // Filter only active job types and sort by display order
        const activeJobTypes = response.data.data
          .filter((jobType: JobType) => jobType.isActive)
          .sort((a: JobType, b: JobType) => a.displayOrder - b.displayOrder);
        setJobTypes(activeJobTypes);
      }
    } catch (error) {
      console.error('Failed to fetch job types:', error);
      toastService.error('Failed to load job types');
    }
  };

=======
  const watchedColor = watch('scheduleColor');  const { user: currentUser } = useAuth();
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
  // Fetch user data
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setLoading(true);
        
<<<<<<< HEAD
        // Fetch job types first
        await fetchJobTypes();
        
=======
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
        // Check if the user has permission to view this profile
        // Only allow if it's the user's own profile or if they're an admin
        if (currentUser && (currentUser.id.toString() === id || currentUser.role === 'Admin')) {
          // Fetch user data from API
          const response = await userAPI.getById(id);
          const userData = response.data.data;
          
<<<<<<< HEAD
          if (userData) {            // Format the user data for the form
=======
          if (userData) {
            // Format the user data for the form
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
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
<<<<<<< HEAD
              role: userData.role || 'Technician',              assignToJobs: userData.assignToJobs !== undefined ? userData.assignToJobs : true,
              trackLocation: userData.trackLocation !== undefined ? userData.trackLocation : false,
              laborCostPerHour: userData.laborCostPerHour || 0,
              jobTypes: userData.jobTypes || [],
=======
              role: userData.role || 'Technician',
              assignToJobs: userData.assignToJobs !== undefined ? userData.assignToJobs : true,
              userType: userData.userType || '1',
              trackLocation: userData.trackLocation !== undefined ? userData.trackLocation : false,
              isPublic: userData.isPublic !== undefined ? userData.isPublic : false,
              laborCostPerHour: userData.laborCostPerHour || 0,
              jobTypes: userData.jobTypes || [],
              skills: userData.skills || [],
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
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
<<<<<<< HEAD
        });        // Make the API call to update user with FormData
=======
        });

        // Make the API call to update user with FormData
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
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
      
<<<<<<< HEAD
      // Update the user context if this is the current user's profile
      if (currentUser && currentUser.id.toString() === id) {
        updateUser({
          name: data.name,
          email: data.email,
          role: data.role as any // Cast to the Role enum type
        });
      }
      
=======
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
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
<<<<<<< HEAD
  }  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-purple-600">
                  {imagePreview ? (
                    <img 
                      src={imagePreview} 
                      alt="Profile" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  {currentUser?.id.toString() === id ? 'My Settings' : 'User Settings'}
                </h1>
                <p className="text-gray-600 mt-1">
                  {currentUser?.id.toString() === id 
                    ? 'Manage your profile and preferences' 
                    : `Manage user profile and preferences for ${watch('name') || 'User'}`}
                </p>
              </div>
            </div>
            
            <div className="mt-4 sm:mt-0 flex space-x-3">
              <button
                onClick={() => history.goBack()}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                <svg className="-ml-1 mr-2 h-4 w-4 text-gray-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
                </svg>
                Back
              </button>
            </div>
          </div>        </div>      
      <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-8">
        {/* Profile Section */}
        <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Profile Information</h3>
                <p className="text-sm text-gray-600">Update your profile picture and basic information</p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="flex flex-col lg:flex-row gap-8">
              {/* Profile Picture Upload */}
              <div className="flex-shrink-0">
                <div className="flex flex-col items-center">
                  <div className="relative group">
                    <div className="w-32 h-32 rounded-xl overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200 border-2 border-gray-200 shadow-inner">
                      {imagePreview ? (
                        <img 
                          src={imagePreview} 
                          alt="Profile" 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-100 to-purple-100 text-gray-400">
                          <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                        <svg className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      </div>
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
                      className="absolute -bottom-2 -right-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full w-10 h-10 flex items-center justify-center cursor-pointer shadow-lg transition-colors duration-200"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    </label>
                  </div>
                  <div className="mt-4 text-center">
                    <p className="text-xs text-gray-500 mb-1">Max file size: 24MB</p>
                    <p className="text-xs text-gray-400">JPG, PNG, GIF</p>
                  </div>
                </div>
              </div>
              
              {/* Basic Info */}
              <div className="flex-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        {...register('name', { required: 'Name is required' })}
                        className={`block w-full px-4 py-3 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                          errors.name ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-white'
                        }`}
                        placeholder="Enter your full name"
                      />
                      {errors.name && (
                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                          <svg className="h-5 w-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                    </div>
                    {errors.name && <p className="mt-2 text-sm text-red-600 flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.name.message}
                    </p>}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address *
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        {...register('email', {
                          required: 'Email is required',
                          pattern: {
                            value: /^\S+@\S+\.\S+$/,
                            message: 'Please enter a valid email address'
                          }
                        })}
                        className={`block w-full px-4 py-3 border rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors ${
                          errors.email ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-white'
                        }`}
                        placeholder="Enter your email address"
                      />
                      {errors.email && (
                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                          <svg className="h-5 w-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                    </div>
                    {errors.email && <p className="mt-2 text-sm text-red-600 flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      {errors.email.message}
                    </p>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>          {/* Roles and Permissions */}
        <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-pink-50">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Roles and Permissions</h3>
                <p className="text-sm text-gray-600">Configure user access and job assignment permissions</p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  User Role
                </label>
                <div className="relative">
                  <select
                    {...register('role')}
                    className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white transition-colors"
                    disabled={currentUser?.role !== 'Admin'}
                  >
                    <option value="Admin">Administrator</option>
                    <option value="Technician">Technician</option>
                    <option value="Dispatcher">Dispatcher</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
                {currentUser?.role !== 'Admin' && (
                  <p className="mt-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    <svg className="w-4 h-4 inline mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    Only administrators can change user roles
                  </p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Assignment
                </label>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="assignToJobs"
                        {...register('assignToJobs')}
                        className="h-5 w-5 text-purple-600 focus:ring-purple-500 border-gray-300 rounded transition-colors"
                        disabled={currentUser?.role !== 'Admin' && currentUser?.id.toString() !== id}
                      />
                      <label htmlFor="assignToJobs" className="ml-3 text-sm font-medium text-gray-700">
                        Can be assigned to jobs
                      </label>
                    </div>
                    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      watch('assignToJobs') 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {watch('assignToJobs') ? 'Active' : 'Inactive'}
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    When enabled, this user can be assigned to work orders and scheduled jobs
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>          {/* Pay and Job Types */}
        <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-green-50 to-emerald-50">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Pay and Job Types</h3>
                <p className="text-sm text-gray-600">Configure labor cost and job type assignments</p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Labor Cost per Hour
                </label>
                <div className="relative rounded-lg shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 text-lg font-semibold">$</span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    {...register('laborCostPerHour')}
                    className="focus:ring-green-500 focus:border-green-500 block w-full pl-8 pr-4 py-3 text-lg border-gray-300 rounded-lg"
                    placeholder="0.00"
                    disabled={currentUser?.role !== 'Admin'}
                  />
                </div>
                {currentUser?.role !== 'Admin' ? (
                  <p className="mt-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    <svg className="w-4 h-4 inline mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    Only administrators can edit pay information
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-gray-500">
                    This hourly rate will be used for job cost calculations
                  </p>
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Types
                </label>
                <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <Controller
                    name="jobTypes"
                    control={control}
                    render={({ field }: { field: { value: string[], onChange: (value: string[]) => void } }) => (
                      <div className="space-y-3">
                        {jobTypes.length > 0 ? (
                          jobTypes.map(type => (
                            <div key={type.id} className="flex items-center p-2 bg-white rounded-md border border-gray-100">
                              <input
                                id={`jobType-${type.id}`}
                                type="checkbox"
                                value={type.id.toString()}
                                checked={field.value.includes(type.id.toString())}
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
                                className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                              />
                              <label htmlFor={`jobType-${type.id}`} className="ml-3 text-sm font-medium text-gray-700 flex-1">
                                {type.name}
                              </label>
                              <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                                {type.duration}h
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-4">
                            <svg className="mx-auto h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                            </svg>
                            <p className="text-sm text-gray-500 mt-2">Loading job types...</p>
                          </div>
                        )}
                      </div>
                    )}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>          {/* Contact Information */}
        <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-red-50">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Contact Information</h3>
                <p className="text-sm text-gray-600">Phone numbers and address details</p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Phone & Address */}
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <div className="flex rounded-lg shadow-sm">
                    <select
                      {...register('phoneCountryCode')}
                      className="focus:ring-orange-500 focus:border-orange-500 inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm"
                    >
                      <option value="+1">🇺🇸 +1</option>
                      <option value="+44">🇬🇧 +44</option>
                      <option value="+61">🇦🇺 +61</option>
                      <option value="+91">🇮🇳 +91</option>
                    </select>
                    <input
                      type="tel"
                      {...register('phone', { 
                        validate: value => !value || validatePhoneNumber(value) || 'Please enter a valid phone number'
                      })}
                      className={`focus:ring-orange-500 focus:border-orange-500 flex-1 block w-full rounded-none rounded-r-lg text-sm border-gray-300 ${
                        errors.phone ? 'border-red-300' : ''
                      }`}
                      placeholder="555-123-4567"
                    />
                  </div>
                  {errors.phone && <p className="mt-2 text-sm text-red-600 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {errors.phone.message}
                  </p>}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Home Address
                  </label>
                  <input
                    type="text"
                    {...register('address')}
                    className="focus:ring-orange-500 focus:border-orange-500 block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    placeholder="Street Address"
                  />
                </div>
                
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      City
                    </label>
                    <input
                      type="text"
                      {...register('city')}
                      className="focus:ring-orange-500 focus:border-orange-500 block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      placeholder="City"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      State
                    </label>
                    <input
                      type="text"
                      {...register('state')}
                      className="focus:ring-orange-500 focus:border-orange-500 block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      placeholder="State"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      ZIP Code
                    </label>
                    <input
                      type="text"
                      {...register('zipCode')}
                      className="focus:ring-orange-500 focus:border-orange-500 block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      placeholder="ZIP"
                    />
                  </div>
                </div>
              </div>
              
              {/* Additional Phone Numbers */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Phone Numbers
                </label>
                <div className="space-y-3">
                  {watch('additionalPhoneNumbers')?.length > 0 ? (
                    <div className="space-y-2">
                      {watch('additionalPhoneNumbers').map((phone: { id: string, number: string }) => (
                        <div key={phone.id} className="flex items-center justify-between bg-gray-50 p-3 rounded-lg border border-gray-200">
                          <div className="flex items-center">
                            <svg className="w-4 h-4 text-gray-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            <span className="text-sm font-medium text-gray-700">{phone.number}</span>
                          </div>
                          <button 
                            type="button"
                            onClick={() => handleRemovePhone(phone.id)}
                            className="text-red-500 hover:text-red-700 p-1 rounded-md hover:bg-red-50 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-gray-50 rounded-lg border border-gray-200 border-dashed">
                      <svg className="mx-auto h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      <p className="text-sm text-gray-500 mt-2">No additional phone numbers</p>
                    </div>
                  )}
                  
                  <button
                    type="button"
                    onClick={() => setShowAdditionalPhoneModal(true)}
                    className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transition-colors"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Add Phone Number
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>          {/* Security Settings */}
        <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-red-50 to-pink-50">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Security Settings</h3>
                <p className="text-sm text-gray-600">Manage security preferences and privacy settings</p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">Two-Factor Authentication</p>
                        <p className="text-xs text-gray-500">Add an extra layer of security to your account</p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <Controller
                        name="twoFactorAuth"
                        control={control}
                        render={({ field }) => (
                          <ToggleSwitch
                            checked={field.value}
                            onChange={field.onChange}
                            disabled={currentUser?.id.toString() !== id}
                          />
                        )}
                      />
                    </div>
                  </div>
                  {currentUser?.id.toString() !== id && (
                    <p className="mt-3 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      <svg className="w-4 h-4 inline mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      Users can only manage their own security settings
                    </p>
                  )}
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">Call Masking</p>
                        <p className="text-xs text-gray-500">Hide your phone number when making business calls</p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <Controller
                        name="callMasking"
                        control={control}
                        render={({ field }) => (
                          <ToggleSwitch
                            checked={field.value}
                            onChange={field.onChange}
                            disabled={currentUser?.role !== 'Admin' && currentUser?.id.toString() !== id}
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="space-y-6">
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">Location Tracking</p>
                        <p className="text-xs text-gray-500">Track location during work hours for job assignments</p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <Controller
                        name="trackLocation"
                        control={control}
                        render={({ field }) => (
                          <ToggleSwitch
                            checked={field.value}
                            onChange={field.onChange}
                            disabled={currentUser?.role !== 'Admin' && currentUser?.id.toString() !== id}
=======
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
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
                          />
                        )}
                      />
                    </div>
<<<<<<< HEAD
                  </div>
                  {(currentUser?.role !== 'Admin' && currentUser?.id.toString() !== id) && (
                    <p className="mt-3 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      <svg className="w-4 h-4 inline mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      Location tracking settings can only be changed by administrators
                    </p>
                  )}
                </div>
                
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h4 className="text-sm font-medium text-blue-900">Privacy Information</h4>
                      <p className="text-xs text-blue-700 mt-1">
                        Location data is only used for job assignment optimization and is not shared with third parties. 
                        You can disable tracking at any time.
=======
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
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
<<<<<<< HEAD
        </div>        {/* Customization */}
        <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-indigo-50 to-blue-50">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM21 5a2 2 0 00-2-2h-4a2 2 0 00-2 2v12a4 4 0 004 4h4a2 2 0 002-2V5z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Customization & Notes</h3>
                <p className="text-sm text-gray-600">Personalize your schedule appearance and add internal notes</p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Schedule Color Theme
                </label>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="grid grid-cols-4 gap-3">
                    {COLOR_OPTIONS.map((colorOption) => (
                      <div 
                        key={colorOption.color}
                        onClick={() => setValue('scheduleColor', colorOption.color)}
                        className={`group relative cursor-pointer rounded-lg p-3 border-2 transition-all duration-200 hover:shadow-md ${
                          watchedColor === colorOption.color 
                            ? 'border-gray-400 shadow-md' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex flex-col items-center space-y-2">
                          <div 
                            className={`w-8 h-8 rounded-full shadow-sm flex items-center justify-center ${
                              watchedColor === colorOption.color ? 'ring-2 ring-offset-2 ring-gray-400' : ''
                            }`}
                            style={{ backgroundColor: colorOption.color }}
                          >
                            {watchedColor === colorOption.color && (
                              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                          <span className="text-xs font-medium text-gray-700 text-center">
                            {colorOption.name}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 p-3 bg-white rounded-md border border-gray-200">
                    <div className="flex items-center space-x-3">
                      <div 
                        className="w-4 h-4 rounded-full flex-shrink-0"
                        style={{ backgroundColor: watchedColor }}
                      ></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">Preview</p>
                        <p className="text-xs text-gray-500">This color will appear in your schedule and calendar events</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Internal Notes
                </label>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <textarea
                    {...register('notes')}
                    rows={8}
                    className="w-full px-3 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors resize-none"
                    placeholder="Add any relevant notes about this user, special instructions, or important information for team members..."
                  />
                  <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                    <span>These notes are only visible to administrators and the user</span>
                    <span>{watch('notes')?.length || 0} characters</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
          {/* Save Button */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-900">Ready to Save</h4>
                  <p className="text-xs text-gray-500">Review your changes and click save to update the profile</p>
                </div>
              </div>
              
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Are you sure you want to discard your changes?')) {
                      window.location.reload();
                    }
                  }}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors duration-200"
                  disabled={saving}
                >
                  <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Reset Changes
                </button>
                
                <Button
                  type="submit"
                  variant="primary"
                  disabled={saving}
                  className="inline-flex items-center px-6 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Saving Changes...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>      </form>
      
      {/* Additional Phone Number Modal */}
      {showAdditionalPhoneModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
            <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-red-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    </div>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-lg font-semibold text-gray-900">Add Phone Number</h3>
                    <p className="text-sm text-gray-600">Enter an additional contact number</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowAdditionalPhoneModal(false);
                    setNewPhoneNumber('');
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-md hover:bg-gray-100"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={newPhoneNumber}
                    onChange={(e) => setNewPhoneNumber(e.target.value)}
                    placeholder="555-123-4567"
                    className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-colors"
                    autoFocus
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleAddPhone();
                      }
                    }}
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    Include area code and use any format (e.g., 555-123-4567 or (555) 123-4567)
                  </p>
                </div>
              </div>
            </div>
            
            <div className="px-6 py-4 bg-gray-50 rounded-b-xl">
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdditionalPhoneModal(false);
                    setNewPhoneNumber('');
                  }}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddPhone}
                  disabled={!newPhoneNumber.trim()}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Add Phone Number
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>    </div>
=======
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
>>>>>>> 1ad9f760bce7af6b58319d16f60f8e9c4b94407d
  );
};

export default UserSettingsPage;
