import React, { useRef } from 'react';
import { toast } from 'react-toastify';
import { Button } from '../Button';
import { api } from '../../utils/apiConfig';
import FilePreview from '../FilePreview';
import ImageThumbnail from '../ImageThumbnail';
import { DotsVerticalIcon, DownloadIcon, TrashIcon, UploadIcon, PaperAirplaneIcon } from '@heroicons/react/outline';
import { PaperClipIcon } from '@heroicons/react/solid';
import { formatFileSize } from '../../utils/fileUtils';
import { APIError } from '../../utils/apiTypes';
import { Attachment } from '../../types';

interface AttachmentsTabProps {
  jobNumber: string;
  attachments: Attachment[];
  isLoadingAttachments: boolean;
  isUploading: boolean;
  attachmentError: string | null;
  activeAttachmentId: number | null;
  showDeleteConfirm: boolean;
  setAttachments: React.Dispatch<React.SetStateAction<Attachment[]>>;
  setIsUploading: React.Dispatch<React.SetStateAction<boolean>>;
  setAttachmentError: React.Dispatch<React.SetStateAction<string | null>>;
  setActiveAttachmentId: React.Dispatch<React.SetStateAction<number | null>>;
  setShowDeleteConfirm: React.Dispatch<React.SetStateAction<boolean>>;
  fetchAttachments: () => Promise<void>;
}

const AttachmentsTab: React.FC<AttachmentsTabProps> = ({
  jobNumber,
  attachments,
  isLoadingAttachments,
  isUploading,
  attachmentError,
  activeAttachmentId,
  showDeleteConfirm,
  setAttachments,
  setIsUploading,
  setAttachmentError,
  setActiveAttachmentId,
  setShowDeleteConfirm,
  fetchAttachments
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: '2-digit', 
      day: '2-digit', 
      year: 'numeric' 
    });
  };
  
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit'
    });
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0 || !jobNumber) return;
    
    setIsUploading(true);
    
    try {
      const formData = new FormData();
      Array.from(files).forEach(file => {
        formData.append('files', file);
      });
      
      const response = await api.post(`/jobs/number/${jobNumber}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      // Refresh the attachments list
      fetchAttachments();
      toast.success('Files uploaded successfully');
    } catch (err) {
      const apiError = err as APIError;
      const errorMessage = apiError.message || 'Failed to upload files';
      setAttachmentError(errorMessage);
      toast.error(errorMessage);
      console.error('Error uploading files:', err);
    } finally {
      setIsUploading(false);
      // Clear the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };
  
  const handleOpenFileDialog = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleDownloadAttachment = (attachment: Attachment) => {
    let fileName;
    // Handle Windows-style absolute paths (e.g., C:\path\to\file)
    if (attachment.fileUrl.match(/^[A-Z]:\\/i)) {
      fileName = attachment.fileUrl.split(/[\\/]/).pop();
    } else {
      fileName = attachment.fileUrl.split('/').pop();
    }
    const downloadUrl = `http://localhost:5000/uploads/${fileName}`;
    window.open(downloadUrl, '_blank');
  };
  
  const handleSendAttachment = async (attachment: Attachment) => {
    try {
      await api.post(`/attachments/${attachment.id}/send`);
      toast.success('Attachment sent successfully');
    } catch (err) {
      const apiError = err as APIError;
      const errorMessage = apiError.message || 'Failed to send attachment';
      toast.error(errorMessage);
      console.error('Error sending attachment:', err);
    }
  };
  
  const handleDeleteAttachment = async (attachment: Attachment) => {
    setActiveAttachmentId(attachment.id);
    setShowDeleteConfirm(true);
  };
  
  const confirmDeleteAttachment = async () => {
    if (!activeAttachmentId) return;
    
    try {
      await api.delete(`/attachments/${activeAttachmentId}`);
      
      // Update local state for optimistic UI
      setAttachments(prev => prev.filter(a => a.id !== activeAttachmentId));
      
      toast.success('Attachment deleted successfully');
    } catch (err) {
      const apiError = err as APIError;
      const errorMessage = apiError.message || 'Failed to delete attachment';
      toast.error(errorMessage);
      console.error('Error deleting attachment:', err);
      // Refresh attachments to ensure UI is in sync
      fetchAttachments();
    } finally {
      setShowDeleteConfirm(false);
      setActiveAttachmentId(null);
    }
  };
  
  const cancelDeleteAttachment = () => {
    setShowDeleteConfirm(false);
    setActiveAttachmentId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header with Upload Button */}
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Attachments</h2>
        <Button
          variant="primary"
          size="sm"
          onClick={handleOpenFileDialog}
          disabled={isUploading}
          className="flex items-center"
        >
          {isUploading ? (
            <div className="w-4 h-4 border-t-2 border-b-2 border-white rounded-full animate-spin mr-2"></div>
          ) : (
            <UploadIcon className="w-4 h-4 mr-2" />
          )}
          Upload Files
        </Button>

        {/* Hidden file input */}
        <input 
          type="file"
          multiple
          ref={fileInputRef}
          onChange={handleFileUpload}
          className="hidden"
          accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt"
        />
      </div>
      
      {/* Attachment Error Display */}
      {attachmentError && (
        <div className="bg-red-100 text-red-700 p-4 rounded-md">
          {attachmentError}
        </div>
      )}
      
      {/* Attachments List */}
      {isLoadingAttachments ? (
        <div className="flex justify-center p-10">
          <div className="w-10 h-10 border-t-2 border-b-2 border-blue-500 rounded-full animate-spin"></div>
        </div>
      ) : attachments.length > 0 ? (
        <div className="grid gap-4">
          {attachments.map((attachment) => (
            <div 
              key={attachment.id}
              className="flex items-center justify-between p-4 bg-white rounded shadow-sm border"
            >
              {/* Left: Thumbnail and Info */}
              <div className="flex items-center">
                {attachment.fileType.startsWith('image/') ? (
                  <ImageThumbnail 
                    src={attachment.fileUrl}
                    alt={attachment.fileName}
                    size="md"
                  />
                ) : (
                  <FilePreview 
                    fileUrl={attachment.fileUrl}
                    fileName={attachment.fileName}
                    fileType={attachment.fileType}
                    size="md"
                  />
                )}
                <div className="ml-4">
                  <div className="text-sm font-medium truncate max-w-xs">
                    {attachment.fileName}
                  </div>
                  <div className="text-xs text-gray-500 flex">
                    <span className="mr-2">{formatFileSize(attachment.fileSize)}</span>
                    <span>•</span>
                    <span className="ml-2">{attachment.fileType.split('/')[1]?.toUpperCase() || 'FILE'}</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    {formatDate(attachment.createdAt)} at {formatTime(attachment.createdAt)}
                  </div>
                </div>
              </div>
              
              {/* Right: Actions */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setActiveAttachmentId(activeAttachmentId === attachment.id ? null : attachment.id)}
                  className="p-2 rounded-full hover:bg-gray-100"
                >
                  <DotsVerticalIcon className="w-5 h-5 text-gray-500" />
                </button>
                
                {/* Actions Dropdown */}
                {activeAttachmentId === attachment.id && (
                  <div className="absolute right-0 z-10 mt-1 w-48 rounded-md bg-white shadow-lg border border-gray-200">
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => handleDownloadAttachment(attachment)}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <DownloadIcon className="w-4 h-4 mr-2" />
                        Download
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendAttachment(attachment)}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <PaperAirplaneIcon className="w-4 h-4 mr-2 transform rotate-45" />
                        Send
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAttachment(attachment)}
                        className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                      >
                        <TrashIcon className="w-4 h-4 mr-2" />
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-gray-50 border border-gray-200 rounded-md p-10 text-center">
          <PaperClipIcon className="mx-auto h-10 w-10 text-gray-400" />
          <p className="mt-2 text-gray-500">
            No files uploaded for this job yet.
          </p>
        </div>
      )}
      
      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Delete Attachment
            </h3>
            <p className="text-gray-500 mb-6">
              Are you sure you want to delete this attachment? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={cancelDeleteAttachment}
                className="px-4 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteAttachment}
                className="px-4 py-2 bg-red-600 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File Upload Button and Input */}
      <div className="mt-4 flex items-center justify-between">
        <div>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            onChange={handleFileUpload}
            multiple
          />
          <Button
            type="button"
            variant="primary"
            onClick={handleOpenFileDialog}
            disabled={isUploading}
            className="flex items-center"
          >
            {isUploading ? (
              <>
                <div className="w-4 h-4 mr-2 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                Uploading...
              </>
            ) : (
              <>
                <UploadIcon className="w-4 h-4 mr-2" />
                Upload Files
              </>
            )}
          </Button>
        </div>
        <div className="text-sm text-gray-500">
          Upload images, documents, or other files related to this job.
        </div>
      </div>
    </div>
  );
};

export default AttachmentsTab;
