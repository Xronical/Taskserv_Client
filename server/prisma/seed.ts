import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { green, blue, yellow, red } from 'chalk';

enum EstimateStatus {
  Unsent = 'Unsent',
  Pending = 'Pending',
  Approved = 'Approved',
  Declined = 'Declined'
}

enum Role {
  Admin = 'Admin',
  Dispatcher = 'Dispatcher',
  Technician = 'Technician'
}

enum JobStatus {
  Submitted = 'Submitted',
  InProgress = 'InProgress',
  Pending = 'Pending',
  WaitingOnParts = 'WaitingOnParts',
  AwaitingApproval = 'AwaitingApproval',
  Unscheduled = 'Unscheduled',
  Completed = 'Completed',
  Cancelled = 'Cancelled'
}

enum PaymentMethod {
  Card = 'Card',
  ACH = 'ACH',
  Cash = 'Cash',
  Check = 'Check',
  TaskServPay = 'TaskServPay'
}

const prisma = new PrismaClient();

async function main() {
  console.log(blue('\n🌱 Starting database seed...\n'));

  try {
    // Create test company
    const company = await prisma.company.create({
      data: {
        name: 'Taskserv Solutions',
        domain: 'taskserv.example.com',
        isActive: true
      }
    });
    console.log(green('✓ Created company:'), yellow(company.name));

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const admin = await prisma.user.create({
      data: {
        email: 'admin@taskserv.example.com',
        password: hashedPassword,
        name: 'System Administrator',
        role: Role.Admin,
        companyId: company.id
      }
    });
    console.log(green('✓ Created admin user:'), yellow(admin.email));

    // Create technician user
    const technicianPassword = await bcrypt.hash('tech123', 10);
    const technician = await prisma.user.create({
      data: {
        email: 'tech@taskserv.example.com',
        password: technicianPassword,
        name: 'John Technician',
        role: Role.Technician,
        companyId: company.id
      }
    });
    console.log(green('✓ Created technician user:'), yellow({
      id: technician.id,
      email: technician.email,
      role: technician.role
    }));

    // Create dispatcher user
    const dispatcherPassword = await bcrypt.hash('dispatch123', 10);
    const dispatcher = await prisma.user.create({
      data: {
        email: 'dispatch@taskserv.example.com',
        password: dispatcherPassword,
        name: 'Sarah Dispatcher',
        role: Role.Dispatcher,
        companyId: company.id
      }
    });
    console.log(green('✓ Created dispatcher user:'), yellow({
      id: dispatcher.id,
      email: dispatcher.email,
      role: dispatcher.role
    }));    // Create test clients
    const clients = await Promise.all([
      prisma.client.create({
        data: {
          name: 'Acme Corporation',
          email: 'contact@acme.example.com',
          phone: '(555) 123-4567',
          address: '123 Business Ave, Suite 100',
          companyId: company.id,
          clientNumber: 1
        }
      }),
      prisma.client.create({
        data: {
          name: 'Tech Solutions Inc',
          email: 'info@techsolutions.example.com',
          phone: '(555) 987-6543',
          address: '456 Innovation Dr',
          companyId: company.id,
          clientNumber: 2
        }
      }),
      prisma.client.create({
        data: {
          name: 'Global Industries',
          email: 'support@global.example.com',
          phone: '(555) 555-5555',
          address: '789 Enterprise Way',
          companyId: company.id,
          clientNumber: 3
        }
      })
    ]);
    console.log(green('✓ Created test clients:'), yellow(clients.map(c => c.name)));

    // Create job types
    const jobTypes = await Promise.all([
      prisma.jobType.create({
        data: {
          name: 'Maintenance',
          duration: 60,
          companyId: company.id
        }
      }),
      prisma.jobType.create({
        data: {
          name: 'Installation',
          duration: 180,
          companyId: company.id
        }
      }),
      prisma.jobType.create({
        data: {
          name: 'Repair',
          duration: 120,
          companyId: company.id
        }
      }),
      prisma.jobType.create({
        data: {
          name: 'Inspection',
          duration: 90,
          companyId: company.id
        }
      })
    ]);
    console.log(green('✓ Created job types:'), yellow(jobTypes.map(jt => jt.name)));

    // Create estimates with different statuses
    const estimates = await Promise.all([
      prisma.estimate.create({
        data: {
          title: 'Annual System Upgrade',
          description: 'Complete system upgrade including hardware and software',
          status: EstimateStatus.Unsent,
          clientId: clients[0].id,
          companyId: company.id,
          total: 4500.00
        }
      }),
      prisma.estimate.create({
        data: {
          title: 'Security System Installation',
          description: 'New security system installation with monitoring setup',
          status: EstimateStatus.Pending,
          clientId: clients[1].id,
          companyId: company.id,
          total: 3200.00
        }
      }),
      prisma.estimate.create({
        data: {
          title: 'Network Infrastructure Upgrade',
          description: 'Complete network infrastructure upgrade with new equipment',
          status: EstimateStatus.Approved,
          clientId: clients[2].id,
          companyId: company.id,
          total: 7500.00
        }
      }),
      prisma.estimate.create({
        data: {
          title: 'Smart Office Implementation',
          description: 'Full smart office automation system',
          status: EstimateStatus.Declined,
          clientId: clients[0].id,
          companyId: company.id,
          total: 12000.00
        }
      })
    ]);
    console.log(green('✓ Created estimates:'), yellow(estimates.map(e => e.title)));

    // Create test jobs with various statuses and link to clients and job types
  // Create a default tax rate
  const defaultTaxRate = await prisma.taxRate.create({
    data: {
      name: "Standard Tax",
      rate: 5.0,
      isDefault: true,
      isActive: true,
      companyId: company.id
    }
  });
  const jobs = await Promise.all([
      prisma.job.create({
        data: {
          title: 'Regular Maintenance Check',
          description: 'Perform routine maintenance inspection',
          status: 'Unscheduled',
          clientId: clients[0].id,
          companyId: company.id,
          jobTypeId: jobTypes[0].id,
          userId: technician.id,
          taxRateId: defaultTaxRate.id,
          jobNumber: 1
        }
      }),
      prisma.job.create({
        data: {
          title: 'New System Installation',
          description: 'Install and configure new system',
          status: 'Pending',
          scheduledAt: new Date(Date.now() + 86400000), // Tomorrow
          clientId: clients[1].id,
          companyId: company.id,
          jobTypeId: jobTypes[1].id,
          taxRateId: defaultTaxRate.id,
          userId: technician.id,
          jobNumber: 2
        }
      }),
      // Job from approved estimate
      prisma.job.create({
        data: {
          title: estimates[2].title,
          description: estimates[2].description || undefined,
          status: 'Submitted',
          clientId: clients[2].id,
          companyId: company.id,
          jobTypeId: jobTypes[1].id,
          userId: technician.id,
          estimateId: estimates[2].id,
          taxRateId: defaultTaxRate.id,
          jobNumber: 3
        }
      }),
      prisma.job.create({
        data: {
          title: 'Emergency Repair',
          description: 'Urgent system repair needed',
          status: 'InProgress',
          clientId: clients[0].id,
          companyId: company.id,
          jobTypeId: jobTypes[2].id,
          userId: technician.id,
          taxRateId: defaultTaxRate.id,
          jobNumber: 4
        }
      }),
      prisma.job.create({
        data: {
          title: 'Annual Safety Inspection',
          description: 'Mandatory annual safety inspection',
          status: 'Completed',
          clientId: clients[1].id,
          companyId: company.id,
          jobTypeId: jobTypes[3].id,
          userId: technician.id,
          taxRateId: defaultTaxRate.id,
          jobNumber: 5
        }
      })]);
    console.log(green('✓ Created test jobs:'), yellow(jobs.map(j => j.title)));

    // Create default tax rates
    const taxRates = await Promise.all([
      prisma.taxRate.create({
        data: {
          name: 'Standard Sales Tax',
          rate: 8.25,
          description: 'Default sales tax rate',
          isDefault: true,
          companyId: company.id
        }
      }),
      prisma.taxRate.create({
        data: {
          name: 'Reduced Rate',
          rate: 5.0,
          description: 'Reduced tax rate for certain services',
          companyId: company.id
        }
      }),
      prisma.taxRate.create({
        data: {
          name: 'Non-Taxable',
          rate: 0.0,
          description: 'Items exempt from tax',
          companyId: company.id
        }
      })
    ]);
    console.log(green('✓ Created tax rates:'), yellow(taxRates.map(tr => tr.name)));

    console.log(blue('\n✨ Seed completed successfully!\n'));
  } catch (error) {
    console.error(red('\n❌ Seed failed:'), error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
