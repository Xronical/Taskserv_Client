/**
 * Service to manage invoice templates
 */
export declare class InvoiceTemplateService {
    /**
     * Get all templates for a company
     */
    getAllTemplates(companyId: number): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        termsAndConditions: string | null;
        isDefault: boolean;
        content: import(".prisma/client/runtime/library").JsonValue;
        headerConfig: import(".prisma/client/runtime/library").JsonValue | null;
        footerConfig: import(".prisma/client/runtime/library").JsonValue | null;
    }[]>;
    /**
     * Get a template by ID
     */
    getTemplateById(id: number, companyId: number): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        termsAndConditions: string | null;
        isDefault: boolean;
        content: import(".prisma/client/runtime/library").JsonValue;
        headerConfig: import(".prisma/client/runtime/library").JsonValue | null;
        footerConfig: import(".prisma/client/runtime/library").JsonValue | null;
    }>;
    /**
     * Create a new template
     */
    createTemplate(companyId: number, data: any): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        termsAndConditions: string | null;
        isDefault: boolean;
        content: import(".prisma/client/runtime/library").JsonValue;
        headerConfig: import(".prisma/client/runtime/library").JsonValue | null;
        footerConfig: import(".prisma/client/runtime/library").JsonValue | null;
    }>;
    /**
     * Update a template
     */
    updateTemplate(id: number, companyId: number, data: any): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        termsAndConditions: string | null;
        isDefault: boolean;
        content: import(".prisma/client/runtime/library").JsonValue;
        headerConfig: import(".prisma/client/runtime/library").JsonValue | null;
        footerConfig: import(".prisma/client/runtime/library").JsonValue | null;
    }>;
    /**
     * Delete a template
     */
    deleteTemplate(id: number, companyId: number): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        termsAndConditions: string | null;
        isDefault: boolean;
        content: import(".prisma/client/runtime/library").JsonValue;
        headerConfig: import(".prisma/client/runtime/library").JsonValue | null;
        footerConfig: import(".prisma/client/runtime/library").JsonValue | null;
    }>;
    /**
     * Set a template as the default
     */
    setDefaultTemplate(id: number, companyId: number): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        termsAndConditions: string | null;
        isDefault: boolean;
        content: import(".prisma/client/runtime/library").JsonValue;
        headerConfig: import(".prisma/client/runtime/library").JsonValue | null;
        footerConfig: import(".prisma/client/runtime/library").JsonValue | null;
    }>;
    /**
     * Get the default template for a company
     */
    getDefaultTemplate(companyId: number): Promise<{
        name: string;
        id: number;
        createdAt: Date;
        updatedAt: Date;
        companyId: number;
        termsAndConditions: string | null;
        isDefault: boolean;
        content: import(".prisma/client/runtime/library").JsonValue;
        headerConfig: import(".prisma/client/runtime/library").JsonValue | null;
        footerConfig: import(".prisma/client/runtime/library").JsonValue | null;
    } | null>;
}
declare const _default: InvoiceTemplateService;
export default _default;
