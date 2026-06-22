import express from 'express';
import {
  approveRoomRequest,
  createRoomRequest,
  getAllRoomRequests,
  getStudentRoomRequests,
  rejectRoomRequest
} from '../controllers/roomRequestControllers.js';

const router = express.Router();

router.get('/', getAllRoomRequests);
router.get('/student/:studentId', getStudentRoomRequests);
router.post('/', createRoomRequest);
router.patch('/:id/approve', approveRoomRequest);
router.patch('/:id/reject', rejectRoomRequest);

export default router;
