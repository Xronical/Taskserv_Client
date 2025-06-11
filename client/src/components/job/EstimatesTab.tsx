import React, { useState, useEffect } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { Button } from '../Button';
import { api } from '../../utils/apiConfig';
import { Estimate } from '../../types/models';
import { APIError } from '../../utils/apiTypes';
import { EstimateStatus } from '../../types/estimate';
import { formatCurrency } from '../../utils/formatters';

interface EstimatesTabProps {
  jobNumber?: string;
}

const EstimatesTab: React.FC<EstimatesTabProps> = ({ jobNumber }) => {
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const history = useHistory();

  useEffect(() => {
    if (jobNumber) {
      fetchEstimates();
    }  }, [jobNumber]);

  const fetchEstimates = async () => {
    if (!jobNumber) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await api.get(`/jobs/number/${jobNumber}/estimates`);
      const estimateData = response.data || [];
      setEstimates(Array.isArray(estimateData) ? estimateData : []);
    } catch (err) {
      const apiError = err as APIError;
      setError(apiError.message || 'Failed to load estimates');
      console.error('Error fetching job estimates:', err);
      setEstimates([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddEstimate = () => {    if (jobNumber) {
      history.push(`/estimates/new?jobNumber=${jobNumber}`);
    }
  };

  // Format date
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Status badge helper
  const getStatusBadgeClass = (status: EstimateStatus) => {
    switch (status) {
      case EstimateStatus.Approved:
        return 'bg-green-100 text-green-800';
      case EstimateStatus.Pending:
        return 'bg-amber-100 text-amber-800';
      case EstimateStatus.Declined:
        return 'bg-red-100 text-red-800';
      case EstimateStatus.Won:
        return 'bg-blue-100 text-blue-800';
      case EstimateStatus.Unsent:
        return 'bg-gray-100 text-gray-800';
      case EstimateStatus.Archived:
        return 'bg-gray-300 text-gray-600';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md">
        <p>Error loading estimates: {error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Estimates</h2>
        <Button 
          variant="primary" 
          size="sm"
          onClick={handleAddEstimate}
        >
          Add Estimate
        </Button>
      </div>      {estimates.length === 0 ? (
        // No estimates view (Image 1)
        <div className="bg-white border border-gray-200 rounded-md overflow-hidden">
          <div className="p-8 text-center">
            <div className="mb-6 flex justify-center">
              <svg className="w-28 h-28 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-700 mb-2">You don't have any estimates yet</h3>
            <p className="text-gray-500 mb-6">Add an estimate to this job to get started</p>
            <Button 
              variant="primary"
              onClick={handleAddEstimate}
              className="mx-auto"
            >
              Add Estimate
            </Button>
          </div>
        </div>
      ) : (
        // Estimates table view (Image 2)
        <div className="bg-white border border-gray-200 rounded-md overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estimate
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {estimates.map((estimate) => (
                <tr key={estimate.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Link to={`/estimates/${estimate.id}`} className="text-blue-600 hover:text-blue-800 font-medium">
                      Estimate {estimate.id}
                    </Link>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {estimate.createdAt ? formatDate(estimate.createdAt) : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeClass(estimate.status as EstimateStatus)}`}>
                      {estimate.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right font-medium">
                    {formatCurrency(estimate.total || 0)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-3">
                      <Link 
                        to={`/estimates/${estimate.id}`}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        View
                      </Link>
                      <Link 
                        to={`/estimates/${estimate.id}/edit`}
                        className="text-gray-600 hover:text-blue-900"
                      >
                        Edit
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default EstimatesTab;
