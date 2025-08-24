// Simple script to refresh localStorage user data
// Run this in the browser console

const refreshUserData = async () => {
  try {
    console.log('🔄 Refreshing user data...');
    
    const token = localStorage.getItem('token');
    if (!token) {
      console.log('❌ No token found. Please log in first.');
      return;
    }

    // Get current user ID from existing localStorage
    const currentUserStr = localStorage.getItem('user');
    if (!currentUserStr) {
      console.log('❌ No user data found in localStorage');
      return;
    }
    
    const currentUser = JSON.parse(currentUserStr);
    const userId = currentUser.id;
    
    console.log('📝 Current user ID:', userId);
    console.log('📝 Current trackLocation:', currentUser.trackLocation);

    // Make API call to get fresh user data
    const response = await fetch(`/api/users/${userId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`API call failed: ${response.status}`);
    }

    const result = await response.json();
    
    if (result.status === 'success' && result.data) {
      const freshUserData = {
        id: result.data.id,
        email: result.data.email,
        name: result.data.name,
        companyId: result.data.companyId,
        role: result.data.role,
        trackLocation: result.data.trackLocation,
        profileImageUrl: result.data.profileImageUrl
      };
      
      // Update localStorage with fresh data
      localStorage.setItem('user', JSON.stringify(freshUserData));
      
      console.log('✅ User data refreshed successfully!');
      console.log('📝 New trackLocation:', freshUserData.trackLocation);
      console.log('📄 Complete updated user:', freshUserData);
      
      // Force page reload to apply changes
      console.log('🔄 Reloading page to apply changes...');
      window.location.reload();
      
    } else {
      console.log('❌ Invalid API response:', result);
    }

  } catch (error) {
    console.error('❌ Error refreshing user data:', error);
  }
};

// Run the refresh
refreshUserData();
