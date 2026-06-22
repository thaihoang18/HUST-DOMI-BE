import express from 'express';
import {
  createMaintenanceRequest,
  getAllMaintenanceRequests,
  getMaintenanceRequestById,
  getStudentMaintenanceRequests,
  rejectMaintenanceRequest,
  resolveMaintenanceRequest,
  startMaintenanceRequest
} from '../controllers/maintenanceRequestControllers.js';

const router = express.Router();

router.get('/', getAllMaintenanceRequests);
router.get('/student/:studentId', getStudentMaintenanceRequests);
router.get('/:id', getMaintenanceRequestById);
router.post('/', createMaintenanceRequest);
router.patch('/:id/processing', startMaintenanceRequest);
router.patch('/:id/resolved', resolveMaintenanceRequest);
router.patch('/:id/reject', rejectMaintenanceRequest);

export default router;
