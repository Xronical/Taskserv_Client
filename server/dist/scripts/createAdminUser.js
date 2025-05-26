"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcrypt"));
const prisma = new client_1.PrismaClient();
const config = {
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
        }); // Create admin user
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
        });
        console.log('\n✅ Admin user created successfully!\n');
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
    }
    catch (error) {
        console.error('\n❌ Error creating admin user:', error);
    }
    finally {
        await prisma.$disconnect();
    }
}
createAdminUser();
