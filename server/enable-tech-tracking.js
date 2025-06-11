// Script to enable location tracking for John Technician
const { PrismaClient } = require('@prisma/client');

async function enableTechnicianTracking() {
  const prisma = new PrismaClient();
  
  try {
    console.log('Enabling location tracking for John Technician...');
    
    const updatedUser = await prisma.user.update({
      where: {
        email: 'tech@taskserv.example.com'
      },
      data: {
        trackLocation: true
      }
    });
    
    console.log('✓ Location tracking enabled for:', updatedUser.name);
    console.log('User ID:', updatedUser.id);
    console.log('Email:', updatedUser.email);
    console.log('Role:', updatedUser.role);
    console.log('Track Location:', updatedUser.trackLocation);
    
  } catch (error) {
    console.error('Error updating user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

enableTechnicianTracking();
