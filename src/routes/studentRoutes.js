import express from 'express';
import {
  createStudent,
  deleteStudent,
  getAllStudents,
  getStudentByStudentId,
  updateStudent
} from '../controllers/studentControllers.js';

const router = express.Router();

router.get('/', getAllStudents);
router.get('/:studentId', getStudentByStudentId);
router.post('/', createStudent);
router.put('/:studentId', updateStudent);
router.delete('/:studentId', deleteStudent);

export default router;
