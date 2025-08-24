// Browser console debug script to check authentication and company context
console.log('=== Authentication & Company Debug ===');

// Check localStorage for authentication data
const token = localStorage.getItem('token');
const user = localStorage.getItem('user');

console.log('Token exists:', !!token);
console.log('User data exists:', !!user);

if (user) {
  try {
    const userData = JSON.parse(user);
    console.log('Current user:', {
      id: userData.id,
      email: userData.email,
      companyId: userData.companyId,
      role: userData.role
    });
    
    if (userData.companyId !== 1) {
      console.log('⚠️  ISSUE FOUND: User belongs to company', userData.companyId, 'but Job #5477 belongs to company 1');
    } else {
      console.log('✅ User belongs to the correct company (1)');
    }
  } catch (error) {
    console.error('Error parsing user data:', error);
  }
}

// Test the specific job API call that's failing
if (token) {
  console.log('\n=== Testing Job API Call ===');
  
  fetch('/api/jobs', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  })
  .then(response => response.json())
  .then(data => {
    const jobs = Array.isArray(data) ? data : (data.data || []);
    console.log('Jobs API returned:', jobs.length, 'jobs');
    
    const job5477 = jobs.find(job => job.jobNumber === 5477);
    if (job5477) {
      console.log('✅ Job #5477 found in API response:', {
        id: job5477.id,
        jobNumber: job5477.jobNumber,
        title: job5477.title,
        clientId: job5477.clientId
      });
    } else {
      console.log('❌ Job #5477 NOT found in API response');
      console.log('Available job numbers:', jobs.map(job => job.jobNumber).slice(0, 20));
    }
  })
  .catch(error => {
    console.error('Error calling jobs API:', error);
  });
}
