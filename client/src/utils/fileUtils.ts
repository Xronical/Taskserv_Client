
/**
 * Utility functions for handling files
 */

/**
 * Constructs a proper URL for accessing a file stored on the server
 * @param fileUrl The file URL/path as stored in the database
 * @returns A complete URL that can be used in the browser
 */
export const getFileUrl = (fileUrl: string): string => {
  // Hard-coded API URL for simplicity (replace with your actual server address)
  const apiBaseUrl = 'http://localhost:5000';
  
  // If it's already a full URL, return it
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
    return fileUrl;
  }
  
  // Extract just the filename (the last part after the last slash)
  const fileName = fileUrl.split('/').pop();
  
  // Construct the proper URL
  return `${apiBaseUrl}/uploads/${fileName}`;
};

/**
 * Get the appropriate icon for a file type
 * @param fileType MIME type of the file
 * @returns The URL to an appropriate icon
 */
export const getFileTypeIcon = (fileType: string): string => {
  if (fileType.startsWith('image/')) {
    return '/icons/image-icon.png';
  } else if (fileType.startsWith('application/pdf')) {
    return '/icons/pdf-icon.png';
  } else if (fileType.includes('excel') || fileType.includes('spreadsheet')) {
    return '/icons/excel-icon.png';
  } else if (fileType.includes('word') || fileType.includes('document')) {
    return '/icons/word-icon.png';
  } else {
    return '/icons/file-icon.png';
  }
};

/**
 * Format file size in a human-readable way
 * @param bytes File size in bytes
 * @returns Formatted file size (e.g., "2.5 MB")
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
