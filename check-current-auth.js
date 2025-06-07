const fs = require('fs');
const path = require('path');

// This script checks the current authentication state that would be in localStorage
// Since we can't directly access localStorage from Node.js, we'll create instructions
// for checking in the browser

console.log('🔍 AUTHENTICATION DEBUGGING INSTRUCTIONS');
console.log('========================================\n');

console.log('To debug the authentication issue, please:');
console.log('1. Open the browser with localhost:3000/invoices/new?jobNumber=5477');
console.log('2. Open Developer Tools (F12)');
console.log('3. Go to the Console tab');
console.log('4. Paste and run the following script:\n');

// Read the debug script and output it
const debugScriptPath = path.join(__dirname, 'client', 'debug-auth.js');
try {
  const debugScript = fs.readFileSync(debugScriptPath, 'utf8');
  console.log('// === PASTE THIS INTO BROWSER CONSOLE ===');
  console.log(debugScript);
  console.log('// === END OF SCRIPT ===\n');
} catch (error) {
  console.error('Error reading debug script:', error.message);
}

console.log('Expected Output:');
console.log('- If user belongs to Company 1: Job #5477 should be found');
console.log('- If user belongs to different company: Job #5477 will NOT be found');
console.log('- This will confirm the root cause of the issue\n');

console.log('Quick check - Let\'s also verify Job #5477 exists in database:');

// Quick database check
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function quickCheck() {
  try {
    const job = await prisma.job.findFirst({
      where: { jobNumber: 5477 },
      include: { 
        client: true,
        company: true 
      }
    });
    
    if (job) {
      console.log('✅ Job #5477 exists:');
      console.log(`   - ID: ${job.id}`);
      console.log(`   - Title: ${job.title}`);
      console.log(`   - Company ID: ${job.companyId} (${job.company?.name})`);
      console.log(`   - Client: ${job.client?.name}`);
      console.log(`   - Deleted: ${job.isDeleted ? 'Yes' : 'No'}`);
    } else {
      console.log('❌ Job #5477 not found in database');
    }
    
    // Check how many companies exist
    const companies = await prisma.company.findMany();
    console.log(`\n📊 Total companies in database: ${companies.length}`);
    companies.forEach(company => {
      console.log(`   - Company ${company.id}: ${company.name}`);
    });
    
  } catch (error) {
    console.error('Database check error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

quickCheck();
