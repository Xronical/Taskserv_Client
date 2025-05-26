"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompanyController = void 0;
const company_service_1 = require("../services/company.service");
const zod_1 = require("zod");
const createCompanySchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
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
}
exports.CompanyController = CompanyController;
