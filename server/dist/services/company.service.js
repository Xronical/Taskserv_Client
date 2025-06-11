"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompanyService = void 0;
const prisma_1 = require("../config/prisma");
class CompanyService {
    static async create(input) {
        const { name } = input;
        return prisma_1.prisma.company.create({
            data: {
                name,
            },
        });
    }
    static async findById(id) {
        return prisma_1.prisma.company.findUnique({
            where: { id },
        });
    }
    static async updateNumberingSettings(companyId, settings) {
        return prisma_1.prisma.company.update({
            where: { id: companyId },
            data: {
                useCodedJobIdentifiers: settings.useCodedJobIdentifiers,
                startingJobNumber: settings.startingJobNumber,
            },
        });
    }
}
exports.CompanyService = CompanyService;
