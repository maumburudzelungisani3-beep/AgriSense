import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { processOfflineSyncQueue } from '../services/syncService';

export const syncOfflineData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { farm_id, items } = req.body;

    if (!farm_id || !Array.isArray(items)) {
      res.status(400).json({ success: false, message: 'farm_id and items array are required' });
      return;
    }

    const result = await processOfflineSyncQueue(userId!, farm_id, items);
    res.json({
      success: true,
      message: `Processed ${result.processed} items with ${result.conflicts} conflicts`,
      result
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
};
