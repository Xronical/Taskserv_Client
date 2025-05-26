import React, { useState } from 'react';
import { DocumentIcon, PhotographIcon } from '@heroicons/react/solid';
import ImagePreviewModal from './ImagePreviewModal';

interface ImageThumbnailProps {
  src: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * A simple thumbnail component specifically for images with error handling
 */
const ImageThumbnail: React.FC<ImageThumbnailProps> = ({
  src,
  alt,
  size = 'md',
  className = '',
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Handle image loading events
  const handleImageLoad = () => {
    setIsLoading(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
    setHasError(true);
    console.error(`Failed to load image: ${src}`);
  };
  // Convert relative URLs to direct URLs if needed
  const getDirectImageUrl = (src: string): string => {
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

  // Make sure we have a proper URL
  const imageUrl = getDirectImageUrl(src);

  // Determine size classes
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-20 h-20'
  }[size];  return (
    <>
      <div 
        className={`relative flex items-center justify-center bg-gray-100 rounded overflow-hidden ${sizeClasses} ${className} cursor-pointer hover:opacity-90 transition-opacity group`}
        onClick={() => setIsPreviewOpen(true)}
        role="button"
        tabIndex={0}
        aria-label={`Preview ${alt}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsPreviewOpen(true);
          }
        }}
      >
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100 bg-opacity-75 z-10">
            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
        {!hasError ? (
          <>
            <img
              src={imageUrl}
              alt={alt}
              className="w-full h-full object-cover"
              onLoad={handleImageLoad}
              onError={handleImageError}
            />
            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-opacity flex items-center justify-center">
              <span className="transform scale-0 group-hover:scale-100 transition-transform text-white text-xs bg-black bg-opacity-50 px-1 py-0.5 rounded">
                Click to preview
              </span>
            </div>
          </>
        ) : (
          <PhotographIcon className="w-6 h-6 text-gray-400" />
        )}
      </div>

      {/* Image Preview Modal */}
      <ImagePreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        imageUrl={src}
        imageTitle={alt}
      />
    </>
  );
};

export default ImageThumbnail;
