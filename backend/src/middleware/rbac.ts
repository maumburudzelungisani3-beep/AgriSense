import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';

export const authorize = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized: User not authenticated' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Forbidden: Access denied for role '${req.user.role}'`
      });
      return;
    }

    next();
  };
};

export const canViewFinances = authorize(['farm_owner', 'farm_manager', 'compliance_auditor']);
export const canManageFarms = authorize(['farm_owner']);
export const canManageOperations = authorize(['farm_owner', 'farm_manager']);
export const canRecordActivities = authorize(['farm_owner', 'farm_manager', 'field_worker']);
