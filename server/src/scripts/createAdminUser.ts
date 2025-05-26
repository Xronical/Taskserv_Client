import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

interface AdminConfig {
  email: string;
  password: string;
  name: string;
  companyName: string;
}

const config: AdminConfig = {
  email: 'admin@taskserv.example.com',
  password: 'admin123',
  name: 'System Administrator',
  companyName: 'TaskServ Admin'
};

async function createAdminUser() {
  try {
    // Check if admin user already exists
    const existingUser = await prisma.user.findFirst({
      where: { email: config.email }
    });

    if (existingUser) {
      console.log('\n⚠️ Admin user already exists!\n');
      console.log('User Details:');
      console.log('-------------');
      console.log(`Name: ${existingUser.name}`);
      console.log(`Email: ${existingUser.email}`);
      console.log(`Role: ${existingUser.role}`);
      console.log(`ID: ${existingUser.id}\n`);
      return;
    }

    // Create a company first
    const company = await prisma.company.create({
      data: {
        name: config.companyName,
        isActive: true
      }
    });// Create admin user
    const hashedPassword = await bcrypt.hash(config.password, 10);
    
    const user = await prisma.user.create({
      data: {
        email: config.email,
        password: hashedPassword,
        name: config.name,
        companyId: company.id,
        role: 'Admin',
        isActive: true
      }
    });    console.log('\n✅ Admin user created successfully!\n');
    console.log('Company Details:');
    console.log('----------------');
    console.log(`Name: ${company.name}`);
    console.log(`ID: ${company.id}`);
    console.log('\nAdmin User Details:');
    console.log('-----------------');
    console.log(`Name: ${user.name}`);
    console.log(`Email: ${user.email}`);
    console.log(`Password: ${config.password}`);
    console.log(`Role: ${user.role}`);
    console.log(`ID: ${user.id}\n`);

  } catch (error) {
    console.error('\n❌ Error creating admin user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createAdminUser();
