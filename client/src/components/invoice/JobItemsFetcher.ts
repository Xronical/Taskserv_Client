import { api } from '../../utils/apiConfig';

/**
 * Fetches job items for a job if they are not already included in the job data
 */
export async function fetchJobItemsIfNeeded(jobData: any): Promise<any> {
  if (!jobData) return jobData;
  
  // If job already has items array with contents, no need to fetch
  if (jobData.items && Array.isArray(jobData.items) && jobData.items.length > 0) {
    console.log('Job already has items, no need to fetch separately', jobData.items.length);
    return jobData;
  }
  
  // Otherwise fetch items separately
  try {
    console.log('No items found in job data, trying to fetch items separately for job ID:', jobData.id);
    const itemsResponse = await api.get(`/jobs/${jobData.id}/items`);
    
    // Handle different API response formats
    let items = itemsResponse.data;
    
    // Some APIs return { data: [...] } format
    if (items && typeof items === 'object' && items.data && Array.isArray(items.data)) {
      items = items.data;
    }
    
    console.log('Job items fetched separately:', items);
    
    if (!Array.isArray(items)) {
      console.warn('Fetched job items are not in an array format:', items);
      items = [];
    }
    
    // Return a new object with items included
    return {
      ...jobData,
      items: items
    };
  } catch (error) {
    console.error('Error fetching job items:', error);
    return jobData;
  }
}
