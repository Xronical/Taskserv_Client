import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { Card } from './Card';
import { Button } from './Button';
import { Input } from './Input';
import { api } from '../utils/apiConfig';

interface JobType {
  id: number;
  name: string;
  duration: number;
  displayOrder: number;
  isActive: boolean;
}

interface JobTypeFormData {
  name: string;
  duration: number;
  displayOrder: number;
}

const JobTypesManager = () => {
  const [jobTypes, setJobTypes] = useState<JobType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState<number | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState<JobTypeFormData>({
    name: '',
    duration: 60,
    displayOrder: 0
  });

  const fetchJobTypes = async () => {
    try {
      const response = await api.get('/job-types');
      if (response.data && response.data.status === 'success') {
        setJobTypes(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching job types:', error);
      toast.error('Failed to fetch job types');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchJobTypes();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'duration' || name === 'displayOrder' ? parseInt(value) || 0 : value
    }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      duration: 60,
      displayOrder: 0
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Job type name is required');
      return;
    }

    try {
      if (isEditing) {
        await api.put(`/job-types/${isEditing}`, formData);
        toast.success('Job type updated successfully');
      } else {
        await api.post('/job-types', formData);
        toast.success('Job type created successfully');
      }
      await fetchJobTypes();
      setIsEditing(null);
      setShowAddForm(false);
      resetForm();
    } catch (error) {
      console.error('Error saving job type:', error);
      toast.error('Failed to save job type');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this job type?')) {
      return;
    }

    try {
      await api.delete(`/job-types/${id}`);
      toast.success('Job type deleted successfully');
      await fetchJobTypes();
    } catch (error) {
      console.error('Error deleting job type:', error);
      toast.error('Failed to delete job type');
    }
  };

  const handleEdit = (jobType: JobType) => {
    setFormData({
      name: jobType.name,
      duration: jobType.duration,
      displayOrder: jobType.displayOrder
    });
    setIsEditing(jobType.id);
    setShowAddForm(true);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-pulse flex space-x-4">
          <div className="rounded-full bg-gray-200 h-12 w-12"></div>
          <div className="flex-1 space-y-4 py-1">
            <div className="h-5 bg-gray-200 rounded w-3/4"></div>
            <div className="space-y-2">
              <div className="h-5 bg-gray-200 rounded"></div>
              <div className="h-5 bg-gray-200 rounded w-5/6"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 h-full min-h-screen p-6 bg-gray-50">
      <div className="flex justify-end mb-6">
        {!showAddForm && (
          <Button 
            onClick={() => setShowAddForm(true)}
            variant="primary"
            size="sm"
            className="flex items-center space-x-2 shadow-sm"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            <span>Add New Job Type</span>
          </Button>
        )}
      </div>

      {showAddForm && (
        <Card className="border border-gray-200 shadow-lg max-w-4xl mx-auto mb-6">
          <div className="border-b border-gray-200 pb-4 mb-6">
            <h2 className="text-xl font-bold text-gray-900">
              {isEditing ? 'Edit Job Type' : 'Create New Job Type'}
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              {isEditing ? 'Modify the details of this job type' : 'Add a new type of job to your service offerings'}
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <Input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="mt-2 block w-full"
                  placeholder="Enter job type name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Duration (minutes)
                </label>
                <div className="mt-2 relative rounded-md shadow-sm">
                  <Input
                    type="number"
                    name="duration"
                    value={formData.duration}
                    onChange={handleInputChange}
                    min={0}
                    className="block w-full pr-12"
                    required
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">min</span>
                  </div>
                </div>
                <p className="mt-2 text-sm text-gray-500">Default duration for this type of job</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Display Order
                </label>
                <Input
                  type="number"
                  name="displayOrder"
                  value={formData.displayOrder}
                  onChange={handleInputChange}
                  min={0}
                  className="mt-2 block w-full"
                  required
                />
                <p className="mt-2 text-sm text-gray-500">Lower numbers appear first in lists</p>
              </div>
            </div>
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setShowAddForm(false);
                  setIsEditing(null);
                  resetForm();
                }}
                className="px-6 py-2"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                className="px-6 py-2"
              >
                {isEditing ? 'Update Job Type' : 'Create Job Type'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="shadow-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-8 py-4 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-8 py-4 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Duration
                </th>
                <th className="px-8 py-4 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Order
                </th>
                <th className="px-8 py-4 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-8 py-4 bg-gray-50 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {jobTypes.map((jobType) => (
                <tr key={jobType.id} className="hover:bg-gray-50 transition-colors duration-150">
                  <td className="px-8 py-5 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{jobType.name}</div>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{jobType.duration} min</div>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-sm text-gray-500">
                    {jobType.displayOrder}
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      jobType.isActive 
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      <span className={`h-2 w-2 mr-2 rounded-full ${
                        jobType.isActive ? 'bg-green-400' : 'bg-red-400'
                      }`}></span>
                      {jobType.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-4">
                      <button
                        onClick={() => handleEdit(jobType)}
                        className="text-indigo-600 hover:text-indigo-900 flex items-center"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                        </svg>
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(jobType.id)}
                        className="text-red-600 hover:text-red-900 flex items-center"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {jobTypes.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-12 text-center">
                    <div className="text-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      <h3 className="mt-4 text-sm font-medium text-gray-900">No job types</h3>
                      <p className="mt-2 text-sm text-gray-500">Get started by creating a new job type</p>
                      <div className="mt-8">
                        <Button
                          onClick={() => setShowAddForm(true)}
                          variant="primary"
                          size="sm"
                          className="flex items-center space-x-2 mx-auto px-6 py-2"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                          </svg>
                          <span>Add Job Type</span>
                        </Button>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default JobTypesManager;
