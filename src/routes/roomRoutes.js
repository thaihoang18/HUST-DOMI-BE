import express from 'express';
import { getAllRooms } from '../controllers/roomControllers.js';
import { createRoom } from '../controllers/roomControllers.js';
import { updateRoom } from '../controllers/roomControllers.js';
import { deleteRoom } from '../controllers/roomControllers.js';
import { getRoomById } from '../controllers/roomControllers.js';
import { removeStudentFromRoom } from '../controllers/roomControllers.js';

const router = express.Router();

router.get("/", getAllRooms);

router.get("/:roomId", getRoomById);

router.post("/", createRoom);

router.delete("/:roomId/students/:studentId", removeStudentFromRoom);

router.put("/:roomId", updateRoom);

router.delete("/:roomId", deleteRoom);

export default router;
