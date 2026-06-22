import express from 'express';
import {
  createAdmin,
  deleteAdmin,
  getAllAdmins,
  getAdminByTeacherId,
  updateAdmin
} from '../controllers/adminControllers.js';

const router = express.Router();


router.get('/', getAllAdmins);
router.get('/:teacherId', getAdminByTeacherId);
router.post('/', createAdmin);
router.put('/:teacherId', updateAdmin);
router.delete('/:teacherId', deleteAdmin);

export default router;
