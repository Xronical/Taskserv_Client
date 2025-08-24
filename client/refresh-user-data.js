// Script to refresh user data in localStorage
// Run this in the browser console to update your user object with the latest fields

console.log('🔄 Refreshing user data...');

// Check current user data
const currentUser = localStorage.getItem('user');
const currentToken = localStorage.getItem('token');

console.log('Current user data:', currentUser);

if (!currentToken) {
  console.log('❌ No token found. Please log in first.');
} else {
  console.log('✅ Token found. Refreshing user data...');
  
  // Clear old user data
  localStorage.removeItem('user');
  
  // Make a fresh login request to get updated user data
  fetch('/api/auth/me', {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${currentToken}`,
      'Content-Type': 'application/json'
    }
  })
  .then(response => response.json())
  .then(data => {
    if (data.user) {
      localStorage.setItem('user', JSON.stringify(data.user));
      console.log('✅ User data refreshed:', data.user);
      console.log('🔄 Please refresh the page to see the updated location tracking status.');
    } else {
      console.log('❌ Failed to refresh user data. Please log out and log in again.');
    }
  })
  .catch(error => {
    console.error('❌ Error refreshing user data:', error);
    console.log('💡 Fallback: Please log out and log in again to refresh your user data.');
  });
}
