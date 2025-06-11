// Paste this directly into your browser console to fix the user data
console.log('🔄 Quick fix: Refreshing user data...');

const token = localStorage.getItem('token');
const currentUserStr = localStorage.getItem('user');

if (!token || !currentUserStr) {
    console.log('❌ Missing token or user data');
} else {
    const currentUser = JSON.parse(currentUserStr);
    console.log('📝 Current user (missing trackLocation):', currentUser);
    
    // Make API call to get fresh user data
    fetch(`/api/users/${currentUser.id}`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => response.json())
    .then(result => {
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
            
            localStorage.setItem('user', JSON.stringify(freshUserData));
            console.log('✅ User data updated!');
            console.log('📝 New user data:', freshUserData);
            console.log('🔄 Reloading page...');
            window.location.reload();
        } else {
            console.log('❌ API Error:', result);
        }
    })
    .catch(error => {
        console.error('❌ Error:', error);
    });
}
