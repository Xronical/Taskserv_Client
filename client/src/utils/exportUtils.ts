// Export utility functions for generating CSV and PDF files

/**
 * Convert data to CSV format and trigger a download
 * @param data Array of objects to convert to CSV
 * @param filename Filename for the downloaded file
 * @param headers Custom headers for the CSV (defaults to object keys)
 */
export const exportToCSV = (
  data: any[],
  filename: string,
  headers?: string[]
) => {
  if (!data || !data.length) {
    return;
  }

  // Use provided headers or extract from first data item
  const csvHeaders = headers || Object.keys(data[0]);
  
  // Create CSV rows
  const csvRows = [
    // Header row
    csvHeaders.join(','),
    // Data rows
    ...data.map(row => {
      return csvHeaders.map(header => {
        // Handle values that need quotes (contain commas, quotes, or newlines)
        const value = row[header] != null ? row[header].toString() : '';
        if (value.includes(',') || value.includes('"') || value.includes('\n')) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',');
    })
  ];

  // Combine rows into CSV content
  const csvContent = csvRows.join('\n');
  
  // Create blob and download link
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  
  // Set up and trigger download
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  
  // Clean up
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Generate a PDF from HTML content using html2pdf library
 * This function assumes html2pdf.js is loaded via CDN or as a dependency
 * @param element HTML element or selector to convert to PDF
 * @param filename Filename for the PDF
 */
export const exportToPDF = async (
  element: HTMLElement | string,
  filename: string,
  options = {}
) => {
  try {
    // Dynamically import html2pdf 
    const html2pdf = (await import('html2pdf.js')).default;
    
    // Default options
    const defaultOptions = {
      margin: 10,
      filename: `${filename}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    
    // Merge default options with provided options
    const mergedOptions = { ...defaultOptions, ...options };
    
    // Generate and download PDF
    return html2pdf().from(element).set(mergedOptions).save();
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF. Please try again.');
  }
};
