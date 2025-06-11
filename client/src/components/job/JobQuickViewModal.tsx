import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Modal } from '../Modal';
import { Button } from '../Button';
import { useHistory } from 'react-router-dom';
import { 
  PhoneIcon, 
  MailIcon, 
  LocationMarkerIcon, 
  ClockIcon,
  UserIcon,
  ClipboardCheckIcon,
  CurrencyDollarIcon,
  DocumentTextIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from '@heroicons/react/outline';

interface JobDetails {
  id: number;
  jobNumber?: number;
  jobId?: string;
  title: string;
  scheduledAt: string;
  endTime?: string;
  status: string;
  client: {
    id: number;
    name: string;
    email?: string;
    phone?: string;
  };
  jobAddress?: string;
  jobCity?: string;
  jobState?: string;
  jobZipCode?: string;
  jobContactPhone?: string;
  jobContactEmail?: string;
  jobContactName?: string;
  total?: number;
  technician?: {
    id: number;
    name: string;
  };
  jobType?: {
    id: number;
    name: string;
  };
  description?: string;
}

interface JobQuickViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobDetails: JobDetails | null;
}

const JobQuickViewModal: React.FC<JobQuickViewModalProps> = ({ isOpen, onClose, jobDetails }) => {
  const history = useHistory();
  const [showFullDescription, setShowFullDescription] = useState(false);
  
  if (!jobDetails) return null;
  
  const fullAddress = [
    jobDetails.jobAddress,
    jobDetails.jobCity,
    jobDetails.jobState,
    jobDetails.jobZipCode
  ].filter(Boolean).join(', ');  const navigateToJobDetails = () => {
    history.push(`/jobs/${jobDetails.jobNumber || jobDetails.id}`);
    onClose();
  };
  
  // Format status with appropriate styling
  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'in progress':
        return 'bg-blue-100 text-blue-800';
      case 'scheduled':
        return 'bg-purple-100 text-purple-800';
      case 'unscheduled':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-4 max-w-lg mx-auto">
        {/* Compact Header */}
        <div className="flex justify-between items-start mb-4 border-b border-gray-200 pb-3">
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-gray-900 truncate">
              {jobDetails.title || `Job #${jobDetails.jobId || jobDetails.id}`}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusStyle(jobDetails.status)} flex items-center`}>
                {jobDetails.status === 'Completed' && <svg className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>}
                {jobDetails.status === 'In Progress' && <svg className="h-3 w-3 mr-1 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>}
                {jobDetails.status === 'Scheduled' && <svg className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>}
                {jobDetails.status === 'Cancelled' && <svg className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>}
                {jobDetails.status}
              </span>
              {jobDetails.jobType && (
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                  {jobDetails.jobType.name}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Key Information - Compact Layout */}
        <div className="space-y-3 mb-4">
          {/* Time & Total */}
          <div className="flex items-center justify-between bg-blue-50 p-3 rounded-lg">
            <div className="flex items-center text-sm text-gray-700">
              <ClockIcon className="h-4 w-4 mr-2 text-blue-500" />
              <span className="font-medium">
                {format(new Date(jobDetails.scheduledAt), 'MMM d, h:mm a')}
                {jobDetails.endTime && (
                  <span className="text-gray-500"> - {format(new Date(jobDetails.endTime), 'h:mm a')}</span>
                )}
              </span>
            </div>
            {jobDetails.total !== undefined && (
              <div className="flex items-center text-sm font-bold text-green-700">
                <CurrencyDollarIcon className="h-4 w-4 mr-1" />
                ${jobDetails.total.toFixed(2)}
              </div>
            )}
          </div>

          {/* Client Info - Inline */}
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center min-w-0 flex-1">
                <UserIcon className="h-4 w-4 mr-2 text-gray-500 flex-shrink-0" />
                <span className="font-medium text-sm text-gray-900 truncate">{jobDetails.client.name}</span>
              </div>
              <div className="flex items-center gap-2 ml-2">
                {jobDetails.client.phone && (
                  <a 
                    href={`tel:${jobDetails.client.phone}`} 
                    className="p-1.5 bg-green-100 text-green-700 rounded-full hover:bg-green-200 transition-colors"
                    title="Call client"
                  >
                    <PhoneIcon className="h-3 w-3" />
                  </a>
                )}
                {jobDetails.client.email && (
                  <a 
                    href={`mailto:${jobDetails.client.email}`} 
                    className="p-1.5 bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200 transition-colors"
                    title="Email client"
                  >
                    <MailIcon className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Address - Compact */}
          {fullAddress && (
            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="flex items-start justify-between">
                <div className="flex items-start min-w-0 flex-1">
                  <LocationMarkerIcon className="h-4 w-4 mr-2 text-gray-500 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-gray-700 leading-tight">{fullAddress}</span>
                </div>
                <a 
                  href={`https://maps.google.com/?q=${encodeURIComponent(fullAddress)}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="p-1.5 bg-red-100 text-red-700 rounded-full hover:bg-red-200 transition-colors ml-2 flex-shrink-0"
                  title="View on Google Maps"
                >
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              </div>
            </div>
          )}

          {/* Technician - Compact */}
          {jobDetails.technician && (
            <div className="bg-yellow-50 p-3 rounded-lg">
              <div className="flex items-center">
                <UserIcon className="h-4 w-4 mr-2 text-yellow-600" />
                <span className="text-sm font-medium text-gray-900">Assigned: {jobDetails.technician.name}</span>
              </div>
            </div>
          )}          {/* Description - Expandable */}
          {jobDetails.description && (
            <div className="bg-gray-50 p-3 rounded-lg">
              <div className="flex items-start justify-between">
                <div className="flex items-start min-w-0 flex-1">
                  <DocumentTextIcon className="h-4 w-4 mr-2 text-gray-500 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm text-gray-700 leading-tight ${!showFullDescription ? 'line-clamp-2' : ''}`}>
                      {jobDetails.description}
                    </p>
                    {jobDetails.description.length > 100 && (
                      <button 
                        onClick={() => setShowFullDescription(!showFullDescription)}
                        className="text-xs text-blue-600 hover:text-blue-800 mt-1 flex items-center"
                      >
                        {showFullDescription ? (
                          <>
                            <ChevronUpIcon className="h-3 w-3 mr-1" />
                            Show less
                          </>
                        ) : (
                          <>
                            <ChevronDownIcon className="h-3 w-3 mr-1" />
                            Show more
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons - Compact */}
        <div className="flex gap-2 pt-3 border-t border-gray-200">
          <Button 
            variant="secondary" 
            onClick={onClose} 
            className="flex-1 text-sm py-2"
          >
            Close
          </Button>
          <Button 
            variant="primary" 
            onClick={navigateToJobDetails} 
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-sm py-2 font-medium"
          >
            View Details
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default JobQuickViewModal;
