// Direct database cleanup
const { PrismaClient } = require('@prisma/client');

async function cleanup() {
  const prisma = new PrismaClient();
  
  try {
    // Delete all existing location records (they're all test data anyway)
    const deleted = await prisma.userLocation.deleteMany({});
    console.log(`Deleted ${deleted.count} location records`);
    
    // Verify
    const remaining = await prisma.userLocation.count();
    console.log(`Remaining location records: ${remaining}`);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

cleanup().then(() => {
  console.log('Cleanup completed');
  process.exit(0);
}).catch(err => {
  console.error('Cleanup failed:', err);
  process.exit(1);
});
