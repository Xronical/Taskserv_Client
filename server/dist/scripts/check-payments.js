"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    try {
        // Check if the Payment table exists
        console.log('Checking if Payment table exists...');
        await prisma.$queryRaw `SELECT * FROM "Payment" LIMIT 1`;
        console.log('Payment table exists in the database.');
        // Count all payments
        const paymentCount = await prisma.payment.count();
        console.log(`Total number of payments in database: ${paymentCount}`);
        // Get all payments
        const payments = await prisma.payment.findMany({
            take: 10, // Limit to 10 records
            include: {
                client: {
                    select: {
                        name: true
                    }
                },
                job: {
                    select: {
                        title: true
                    }
                }
            }
        });
        console.log('First 10 payments:', JSON.stringify(payments, null, 2));
    }
    catch (error) {
        if (error.message.includes('does not exist')) {
            console.error('Payment table does not exist in the database!');
        }
        else {
            console.error('Error querying the database:', error);
        }
    }
    finally {
        await prisma.$disconnect();
    }
}
main();
