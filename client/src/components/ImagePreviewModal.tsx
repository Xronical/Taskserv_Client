import React, { useEffect, useState } from 'react';
import { XIcon } from '@heroicons/react/solid';

interface ImagePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  imageTitle?: string;
}

/**
 * A modal component to display a full-size image preview
 */
const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  imageTitle = 'Image Preview'
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Reset loading state when imageUrl changes
  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      setError(false);
    }
  }, [imageUrl, isOpen]);

  // Handle keyboard events (Escape to close)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Convert file paths to proper URLs
  const getImageUrl = (src: string): string => {
    // If it's already a full URL, return it
    if (src.startsWith('http://') || src.startsWith('https://')) {
      return src;
    }
    
    // Hard-coded API URL for simplicity
    const apiBaseUrl = 'http://localhost:5000';
    
    // Handle Windows-style absolute paths (e.g., C:\path\to\file)
    if (src.match(/^[A-Z]:\\/i)) {
      // Extract just the filename (the last part after the last slash or backslash)
      const fileName = src.split(/[\\/]/).pop();
      return `${apiBaseUrl}/uploads/${fileName}`;
    }
    
    // Extract just the filename (the last part after the last slash)
    const fileName = src.split('/').pop();
    
    // Construct the proper URL
    return `${apiBaseUrl}/uploads/${fileName}`;
  };

  const handleImageLoad = () => {
    setLoading(false);
  };

  const handleImageError = () => {
    setLoading(false);
    setError(true);
  };

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-black bg-opacity-75 flex items-center justify-center p-4 animate-fadeIn">
      {/* Modal content */}
      <div className="relative bg-white rounded-lg shadow-xl max-w-6xl max-h-[90vh] w-auto h-auto overflow-hidden animate-scaleIn">
        {/* Header with close button */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900 truncate max-w-xl">
            {imageTitle}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-500 rounded-full p-1"
            aria-label="Close"
          >
            <XIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Image container */}
        <div className="relative overflow-auto max-h-[calc(90vh-8rem)] flex items-center justify-center bg-gray-100">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-200 bg-opacity-75 z-10">
              <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}

          {error ? (
            <div className="p-8 text-center text-red-500">
              Failed to load image
            </div>
          ) : (
            <img
              src={getImageUrl(imageUrl)}
              alt={imageTitle}
              className="max-w-full max-h-[calc(90vh-8rem)] object-contain"
              onLoad={handleImageLoad}
              onError={handleImageError}
            />
          )}
        </div>

        {/* Footer with actions */}
        <div className="flex justify-end space-x-2 p-4 border-t border-gray-200">
          <button
            onClick={() => window.open(getImageUrl(imageUrl), '_blank')}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Open in New Tab
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImagePreviewModal;
