interface FieldValidation {
    id?: number;
    fieldId: string;
    label: string;
    isRequired: boolean;
}
export declare class FieldValidationService {
    getValidationSettings(): Promise<FieldValidation[]>;
    updateValidationSettings(settings: FieldValidation[]): Promise<FieldValidation[]>;
    resetToDefaults(): Promise<FieldValidation[]>;
}
export {};
