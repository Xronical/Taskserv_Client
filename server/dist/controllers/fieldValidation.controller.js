"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getValidationSettings = getValidationSettings;
exports.updateValidationSettings = updateValidationSettings;
exports.resetValidationDefaults = resetValidationDefaults;
const fieldValidation_service_1 = require("../services/fieldValidation.service");
const service = new fieldValidation_service_1.FieldValidationService();
async function getValidationSettings(req, res) {
    try {
        const settings = await service.getValidationSettings();
        res.json(settings);
    }
    catch (error) {
        console.error('Error fetching validation settings:', error);
        res.status(500).json({ error: 'Failed to fetch validation settings' });
    }
}
async function updateValidationSettings(req, res) {
    try {
        const settings = req.body.fields;
        const updatedSettings = await service.updateValidationSettings(settings);
        res.json(updatedSettings);
    }
    catch (error) {
        console.error('Error updating validation settings:', error);
        res.status(500).json({ error: 'Failed to update validation settings' });
    }
}
async function resetValidationDefaults(req, res) {
    try {
        const settings = await service.resetToDefaults();
        res.json(settings);
    }
    catch (error) {
        console.error('Error resetting validation defaults:', error);
        res.status(500).json({ error: 'Failed to reset validation defaults' });
    }
}
