import { Router, Request, Response } from 'express';
import { FieldValidationService } from '../services/fieldValidation.service';
import { authenticateUser } from '../middleware/auth';

const router = Router();
const service = new FieldValidationService();

// Get validation settings
const getValidationSettings = async (req: Request, res: Response) => {
  try {
    const settings = await service.getValidationSettings();
    res.json(settings);
  } catch (error) {
    console.error('Error fetching validation settings:', error);
    res.status(500).json({ error: 'Failed to fetch validation settings' });
  }
};

router.get('/', authenticateUser, getValidationSettings);

// Update validation settings
const updateValidationSettings = async (req: Request, res: Response) => {
  try {
    const settings = req.body.fields;
    const updatedSettings = await service.updateValidationSettings(settings);
    res.json(updatedSettings);
  } catch (error) {
    console.error('Error updating validation settings:', error);
    res.status(500).json({ error: 'Failed to update validation settings' });
  }
};

router.put('/', authenticateUser, updateValidationSettings);

// Reset validation settings to defaults
const resetToDefaults = async (req: Request, res: Response) => {
  try {
    const settings = await service.resetToDefaults();
    res.json(settings);
  } catch (error) {
    console.error('Error resetting validation defaults:', error);
    res.status(500).json({ error: 'Failed to reset validation defaults' });
  }
};

router.post('/reset', authenticateUser, resetToDefaults);

export default router;
