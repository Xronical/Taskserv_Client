import { Request, Response } from 'express';
import { FieldValidationService } from '../services/fieldValidation.service';

const service = new FieldValidationService();

export async function getValidationSettings(req: Request, res: Response) {
  try {
    const settings = await service.getValidationSettings();
    res.json(settings);
  } catch (error) {
    console.error('Error fetching validation settings:', error);
    res.status(500).json({ error: 'Failed to fetch validation settings' });
  }
}

export async function updateValidationSettings(req: Request, res: Response) {
  try {
    const settings = req.body.fields;
    const updatedSettings = await service.updateValidationSettings(settings);
    res.json(updatedSettings);
  } catch (error) {
    console.error('Error updating validation settings:', error);
    res.status(500).json({ error: 'Failed to update validation settings' });
  }
}

export async function resetValidationDefaults(req: Request, res: Response) {
  try {
    const settings = await service.resetToDefaults();
    res.json(settings);
  } catch (error) {
    console.error('Error resetting validation defaults:', error);
    res.status(500).json({ error: 'Failed to reset validation defaults' });
  }
}
