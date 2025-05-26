import React, { useState } from 'react';
import { DocumentIcon, PhotographIcon } from '@heroicons/react/solid';
import ImagePreviewModal from './ImagePreviewModal';

interface FilePreviewProps {
  fileUrl: string;
  fileName: string;
  fileType: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * A component to display a preview of a file, with appropriate handling for images and other file types
 */
const FilePreview: React.FC<FilePreviewProps> = ({ 
  fileUrl, 
  fileName, 
  fileType, 
  size = 'md',
  className = ''
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Determine sizes based on size prop
  const dimensions = {
    sm: 'h-8 w-8',
    md: 'h-12 w-12',
    lg: 'h-20 w-20'
  }[size];
  // Handle image loading events
  const handleImageLoad = () => {
    setIsLoading(false);
  };
  const handleImageError = () => {
    setIsLoading(false);
    setHasError(true);
    console.error(`Failed to load image: ${fileUrl}`);
  };
  // Generate direct URL for display - this is more reliable for thumbnails
  const getDirectFileUrl = (fileUrl: string): string => {
    // Hard-coded API URL for simplicity
    const apiBaseUrl = 'http://localhost:5000';
    
    // If it's already a full URL, return it
    if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
      return fileUrl;
    }
    
    // Handle Windows-style absolute paths (e.g., C:\path\to\file)
    if (fileUrl.match(/^[A-Z]:\\/i)) {
      // Extract just the filename (the last part after the last slash or backslash)
      const fileName = fileUrl.split(/[\\/]/).pop();
      return `${apiBaseUrl}/uploads/${fileName}`;
    }
    
    // Extract just the filename (the last part after the last slash)
    const fileName = fileUrl.split('/').pop();
    
    // Construct the proper URL
    return `${apiBaseUrl}/uploads/${fileName}`;
  };
    // Use direct URL construction for thumbnails
  const displayUrl = getDirectFileUrl(fileUrl);
  
  // Determine which element to display
  const renderContent = () => {
    // If it's an image file and hasn't errored
    if (fileType.startsWith('image/') && !hasError) {
      return (
        <>
          {/* Show loading indicator if needed */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-100 bg-opacity-75">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}          {/* The actual image */}
          <img 
            src={displayUrl} 
            alt={fileName}
            className={`object-cover rounded ${isLoading ? 'opacity-0' : 'opacity-100'} cursor-pointer hover:opacity-90 transition-opacity`}
            style={{ width: '100%', height: '100%' }}
            onLoad={handleImageLoad}
            onError={handleImageError}
            onClick={(e) => {
              e.stopPropagation();
              setIsPreviewOpen(true);
            }}
          />
          <div 
            className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-10 transition-opacity flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation();
              setIsPreviewOpen(true);
            }}
          >
            <span className="opacity-0 hover:opacity-100 transition-opacity text-white text-xs bg-black bg-opacity-50 px-1 py-0.5 rounded">
              Click to preview
            </span>
          </div>
        </>
      );
    }
    
    // For non-image files or when image loading fails
    return (
      <div className="flex items-center justify-center w-full h-full">
        {fileType.startsWith('image/') ? (
          <PhotographIcon className="w-6 h-6 text-gray-400" />
        ) : (
          <DocumentIcon className="w-6 h-6 text-gray-400" />
        )}
      </div>
    );
  };  return (
    <>
      <div 
        className={`relative overflow-hidden bg-gray-100 rounded flex items-center justify-center ${dimensions} ${className}`}
        tabIndex={fileType.startsWith('image/') ? 0 : undefined}
        role={fileType.startsWith('image/') ? "button" : undefined}
        aria-label={fileType.startsWith('image/') ? `Preview ${fileName}` : undefined}
        onKeyDown={(e) => {
          if (fileType.startsWith('image/') && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setIsPreviewOpen(true);
          }
        }}
      >
        {renderContent()}
      </div>

      {/* Image Preview Modal - Only for image files */}
      {fileType.startsWith('image/') && (
        <ImagePreviewModal
          isOpen={isPreviewOpen}
          onClose={() => setIsPreviewOpen(false)}
          imageUrl={fileUrl}
          imageTitle={fileName}
        />
      )}
    </>
  );
};

export default FilePreview;
