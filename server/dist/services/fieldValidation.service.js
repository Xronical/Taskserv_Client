"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FieldValidationService = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
const defaultFields = [
    { fieldId: 'firstName', label: 'First Name Required?', isRequired: true },
    { fieldId: 'lastName', label: 'Last Name Required?', isRequired: false },
    { fieldId: 'companyName', label: 'Client Company Name Required?', isRequired: false },
    { fieldId: 'primaryPhone', label: 'Primary Phone Required?', isRequired: false },
    { fieldId: 'emailAddress', label: 'Email Address Required?', isRequired: false },
    { fieldId: 'secondaryPhone', label: 'Secondary Phone Required?', isRequired: false },
    { fieldId: 'externalCompany', label: 'External Company or Ad Group Required?', isRequired: false },
    { fieldId: 'paymentApproval', label: 'Payment Approval # Required?', isRequired: false },
    { fieldId: 'parts', label: 'Parts Required?', isRequired: false },
    { fieldId: 'total', label: 'Total Required?', isRequired: false },
    { fieldId: 'clientAddress', label: 'Client Address Required', isRequired: true },
    { fieldId: 'jobAddress', label: 'Job Address Required', isRequired: true },
    { fieldId: 'jobType', label: 'Job Type Required', isRequired: true }
];
class FieldValidationService {
    async getValidationSettings() {
        const settings = await prisma.fieldValidation.findMany({
            orderBy: { fieldId: 'asc' }
        });
        if (settings.length === 0) {
            // If no settings exist, return default fields
            return defaultFields;
        }
        return settings;
    }
    async updateValidationSettings(settings) {
        // Delete existing settings first
        await prisma.fieldValidation.deleteMany({});
        // Create new settings
        await prisma.fieldValidation.createMany({
            data: settings.map(setting => ({
                fieldId: setting.fieldId,
                label: setting.label,
                isRequired: setting.isRequired
            }))
        });
        return await this.getValidationSettings();
    }
    async resetToDefaults() {
        // Delete all existing settings
        await prisma.fieldValidation.deleteMany({});
        // Create default settings
        await prisma.fieldValidation.createMany({
            data: defaultFields
        });
        return await this.getValidationSettings();
    }
}
exports.FieldValidationService = FieldValidationService;
