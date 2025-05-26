"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const fieldValidation_service_1 = require("../services/fieldValidation.service");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
const service = new fieldValidation_service_1.FieldValidationService();
// Get validation settings
const getValidationSettings = async (req, res) => {
    try {
        const settings = await service.getValidationSettings();
        res.json(settings);
    }
    catch (error) {
        console.error('Error fetching validation settings:', error);
        res.status(500).json({ error: 'Failed to fetch validation settings' });
    }
};
router.get('/', auth_1.authenticateUser, getValidationSettings);
// Update validation settings
const updateValidationSettings = async (req, res) => {
    try {
        const settings = req.body.fields;
        const updatedSettings = await service.updateValidationSettings(settings);
        res.json(updatedSettings);
    }
    catch (error) {
        console.error('Error updating validation settings:', error);
        res.status(500).json({ error: 'Failed to update validation settings' });
    }
};
router.put('/', auth_1.authenticateUser, updateValidationSettings);
// Reset validation settings to defaults
const resetToDefaults = async (req, res) => {
    try {
        const settings = await service.resetToDefaults();
        res.json(settings);
    }
    catch (error) {
        console.error('Error resetting validation defaults:', error);
        res.status(500).json({ error: 'Failed to reset validation defaults' });
    }
};
router.post('/reset', auth_1.authenticateUser, resetToDefaults);
exports.default = router;
