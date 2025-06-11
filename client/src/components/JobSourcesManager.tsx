import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { Card } from './Card';
import { Button } from './Button';
import { api } from '../utils/apiConfig';
import JobSourceModal from './JobSourceModal';
import { Modal } from './Modal';

interface JobSource {
  id: number;
  name: string;
  displayOrder: number;
  isActive: boolean;
}

const JobSourcesManager = () => {
  const [jobSources, setJobSources] = useState<JobSource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedJobSource, setSelectedJobSource] = useState<JobSource | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteJobSourceId, setDeleteJobSourceId] = useState<number | null>(null);

  const fetchJobSources = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/job-sources');
      if (response.data && response.data.status === 'success') {
        setJobSources(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching job sources:', error);
      toast.error('Failed to fetch job sources');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchJobSources();
  }, []);

  const handleEdit = (jobSource: JobSource) => {
    setSelectedJobSource(jobSource);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    setDeleteJobSourceId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (deleteJobSourceId === null) return;

    try {
      await api.delete(`/job-sources/${deleteJobSourceId}`);
      toast.success('Job source deleted successfully');
      await fetchJobSources();
    } catch (error) {
      console.error('Error deleting job source:', error);
      toast.error('Failed to delete job source');
    } finally {
      setShowDeleteModal(false);
      setDeleteJobSourceId(null);
    }
  };

  const handleAddNew = () => {
    setSelectedJobSource(null);
    setIsModalOpen(true);
  };

  const handleModalSuccess = () => {
    fetchJobSources();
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
        <Button 
          onClick={handleAddNew}
          variant="primary"
          size="sm"
          className="flex items-center space-x-2 shadow-sm"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          <span>Add New Job Source</span>
        </Button>
      </div>

      <Card className="shadow-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-8 py-4 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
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
              {jobSources.map((jobSource) => (
                <tr key={jobSource.id} className="hover:bg-gray-50 transition-colors duration-150">
                  <td className="px-8 py-5 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{jobSource.name}</div>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-sm text-gray-500">
                    {jobSource.displayOrder}
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      jobSource.isActive 
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      <span className={`h-2 w-2 mr-2 rounded-full ${
                        jobSource.isActive ? 'bg-green-400' : 'bg-red-400'
                      }`}></span>
                      {jobSource.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-8 py-5 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-4">
                      <button
                        onClick={() => handleEdit(jobSource)}
                        className="text-indigo-600 hover:text-indigo-900 flex items-center"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1.5" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                        </svg>
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(jobSource.id)}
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
              {jobSources.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-8 py-12 text-center">
                    <div className="text-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      <h3 className="mt-4 text-sm font-medium text-gray-900">No job sources</h3>
                      <p className="mt-2 text-sm text-gray-500">Get started by creating a new job source</p>
                      <div className="mt-8">
                        <Button
                          onClick={handleAddNew}
                          variant="primary"
                          size="sm"
                          className="flex items-center space-x-2 mx-auto px-6 py-2"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                          </svg>
                          <span>Add Job Source</span>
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

      {/* Job Source Modal */}
      <JobSourceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        jobSource={selectedJobSource}
        onSuccess={handleModalSuccess}
      />

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <Modal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          title="Delete Job Source"
        >
          <div className="p-6 bg-white rounded-lg shadow-md">
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to delete this job source? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default JobSourcesManager;
