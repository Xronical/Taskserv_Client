"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompanyController = void 0;
const company_service_1 = require("../services/company.service");
const zod_1 = require("zod");
const createCompanySchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
});
const numberingSettingsSchema = zod_1.z.object({
    useCodedJobIdentifiers: zod_1.z.boolean(),
    startingJobNumber: zod_1.z.number().min(1).max(999999),
});
class CompanyController {
    static async create(req, res) {
        try {
            const validatedData = createCompanySchema.parse(req.body);
            const company = await company_service_1.CompanyService.create(validatedData);
            res.status(201).json(company);
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({ errors: error.errors });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(400).json({ message });
        }
    }
    static async getNumberingSettings(req, res) {
        try {
            console.log('🔍 GET numbering settings called, companyId:', req.companyId);
            if (!req.companyId) {
                console.log('❌ No companyId in request');
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const company = await company_service_1.CompanyService.findById(req.companyId);
            if (!company) {
                console.log('❌ Company not found for ID:', req.companyId);
                return res.status(404).json({ message: 'Company not found' });
            }
            console.log('✅ Found company:', company.name, 'useCodedJobIdentifiers:', company.useCodedJobIdentifiers, 'startingJobNumber:', company.startingJobNumber);
            res.json({
                useCodedJobIdentifiers: company.useCodedJobIdentifiers,
                startingJobNumber: company.startingJobNumber
            });
        }
        catch (error) {
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
    static async updateNumberingSettings(req, res) {
        try {
            console.log('🔧 PUT numbering settings called, companyId:', req.companyId);
            console.log('📝 Request body:', req.body);
            if (!req.companyId) {
                console.log('❌ No companyId in request');
                return res.status(401).json({ message: 'Unauthorized' });
            }
            const validatedData = numberingSettingsSchema.parse(req.body);
            console.log('✅ Validated data:', validatedData);
            const updatedCompany = await company_service_1.CompanyService.updateNumberingSettings(req.companyId, validatedData);
            console.log('✅ Updated company settings successfully');
            res.json({
                useCodedJobIdentifiers: updatedCompany.useCodedJobIdentifiers,
                startingJobNumber: updatedCompany.startingJobNumber
            });
        }
        catch (error) {
            if (error instanceof zod_1.z.ZodError) {
                return res.status(400).json({ errors: error.errors });
            }
            const message = error instanceof Error ? error.message : 'An error occurred';
            res.status(500).json({ message });
        }
    }
}
exports.CompanyController = CompanyController;
