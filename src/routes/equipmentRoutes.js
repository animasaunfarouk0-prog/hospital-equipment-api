// src/routes/equipmentRoutes.js
import { Router } from 'express';
// Use the file name you gave your guards (requireAuth and requireRole)
import { requireAuth, requireRole } from '../middlewares/guard.js';
import {
  validateEquipmentQuery,
  validateCreateEquipment,
} from '../middlewares/equipmentMiddleware.js';
import { listEquipment, createEquipment } from '../controllers/equipmentController.js';

const router = Router();

// Public
router.get('/', validateEquipmentQuery, listEquipment);

// Verified hospital staff only
router.post(
  '/',
  requireAuth,
  requireRole('HOSPITAL_STAFF'),
  validateCreateEquipment,
  createEquipment
);

export default router;