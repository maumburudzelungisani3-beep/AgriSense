import { Response, NextFunction } from 'express';
import pool from '../config/db';
import { AuthRequest } from './auth';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isValidUuid = (val: unknown): val is string =>
  typeof val === 'string' && UUID_REGEX.test(val);

export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable (min 16 chars) must be set in production.');
  }
  return 'agrisense_dev_only_jwt_secret_change_in_production_2026';
};

export const userHasFarmAccess = async (farmId: string, userId: string): Promise<boolean> => {
  if (!isValidUuid(farmId) || !isValidUuid(userId)) return false;
  const res = await pool.query(
    `SELECT 1 FROM farms f
     LEFT JOIN farm_members fm ON f.id = fm.farm_id
     WHERE f.id = $1 AND (f.owner_id = $2 OR fm.user_id = $2)
     LIMIT 1`,
    [farmId, userId]
  );
  return (res.rowCount || 0) > 0;
};

/**
 * Resolves farm_id from request query/body/params (direct or via parent resource ID)
 * and enforces that req.user owns or is a member of that farm.
 */
export const requireFarmAccess = (options?: { paramIsFarmId?: boolean; optional?: boolean }) => {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, message: 'Authentication required' });
        return;
      }

      let farmId: string | undefined =
        (options?.paramIsFarmId ? req.params.id : undefined) ||
        (typeof req.query.farmId === 'string' ? req.query.farmId : undefined) ||
        (typeof req.query.farm_id === 'string' ? req.query.farm_id : undefined) ||
        req.body?.farm_id ||
        req.body?.farmId;

      if (!farmId) {
        const parcelId = req.params.parcelId || (typeof req.query.parcelId === 'string' ? req.query.parcelId : undefined) || req.body?.parcel_id;
        const cycleId = (typeof req.query.cycleId === 'string' ? req.query.cycleId : undefined) || req.body?.crop_cycle_id;
        const itemId = req.body?.item_id;
        const animalId = req.body?.animal_id;
        const machineryId = req.body?.machinery_id;
        const warehouseId = req.body?.warehouse_id;
        const workerId = req.body?.worker_id;

        if (isValidUuid(parcelId)) {
          const r = await pool.query('SELECT farm_id FROM parcels WHERE id = $1', [parcelId]);
          farmId = r.rows[0]?.farm_id;
        } else if (isValidUuid(cycleId)) {
          const r = await pool.query(
            'SELECT p.farm_id FROM crop_cycles cc JOIN parcels p ON cc.parcel_id = p.id WHERE cc.id = $1',
            [cycleId]
          );
          farmId = r.rows[0]?.farm_id;
        } else if (isValidUuid(itemId)) {
          const r = await pool.query('SELECT farm_id FROM inventory_items WHERE id = $1', [itemId]);
          farmId = r.rows[0]?.farm_id;
        } else if (isValidUuid(animalId)) {
          const r = await pool.query('SELECT farm_id FROM livestock_animals WHERE id = $1', [animalId]);
          farmId = r.rows[0]?.farm_id;
        } else if (isValidUuid(machineryId)) {
          const r = await pool.query('SELECT farm_id FROM machinery WHERE id = $1', [machineryId]);
          farmId = r.rows[0]?.farm_id;
        } else if (isValidUuid(warehouseId)) {
          const r = await pool.query('SELECT farm_id FROM warehouses WHERE id = $1', [warehouseId]);
          farmId = r.rows[0]?.farm_id;
        } else if (isValidUuid(workerId)) {
          const r = await pool.query('SELECT farm_id FROM workers WHERE id = $1', [workerId]);
          farmId = r.rows[0]?.farm_id;
        }
      }

      if (!farmId) {
        if (options?.optional) {
          next();
          return;
        }
        res.status(400).json({ success: false, message: 'A valid farmId is required for this request' });
        return;
      }

      if (!isValidUuid(farmId)) {
        res.status(400).json({ success: false, message: 'Invalid farmId format' });
        return;
      }

      const allowed = await userHasFarmAccess(farmId, userId);
      if (!allowed) {
        res.status(403).json({ success: false, message: 'Access denied: you do not have permission for this farm' });
        return;
      }

      next();
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  };
};
