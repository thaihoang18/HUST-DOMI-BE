import Room from '../models/Room.js';
import Student from '../models/Student.js';

const populateRoomStudents = (query) =>
  query.populate({
    path: 'students',
    select: 'studentId fullName email phone gender currentRoom'
  });

export const getAllRooms = async (req, res) => {
  try{
    const rooms = await Room.find();

    // Tự bổ sung roomId cho dữ liệu phòng được tạo trước khi có field này.
    await Promise.all(
      rooms
        .filter((room) => !room.roomId)
        .map((room) => room.save())
    );

    const populatedRooms = await populateRoomStudents(Room.find());
    res.status(200).json(populatedRooms);
  } catch (error) {
    console.error('Error fetching rooms:', error);
    res.status(500).json({ message: error.message });
  }
};

export const createRoom = async(req, res) => {
  try {
    const { roomNumber, block, type, genderAllocation, pricePerMonth, facilities } = req.body;
    const newRoom = new Room({
      roomNumber,
      block,
      type,
      genderAllocation,
      pricePerMonth,
      facilities
    });

    await newRoom.save();
    res.status(201).json(newRoom);
  } catch (error) {
    console.error('Error creating room:', error);
    res.status(error.code === 11000 ? 409 : 500).json({
      message:
        error.code === 11000
          ? 'Room ID đã tồn tại trong hệ thống'
          : error.message
    });
}
};

export const updateRoom = async (req, res) => {
  try {
    const {
      roomNumber,
      block,
      type,
      genderAllocation,
      pricePerMonth,
      facilities,
      status
    } = req.body;

    const room = await Room.findOne({ roomId: req.params.roomId.toUpperCase() });

    if (!room) {
      return res.status(404).json({ message: "Can't find room" });
    }

    room.roomNumber = roomNumber;
    room.block = block;
    room.type = type;
    room.genderAllocation = genderAllocation;
    room.pricePerMonth = pricePerMonth;
    room.facilities = facilities;
    room.status = status || room.status;

    await room.save();
    await room.populate({
      path: 'students',
      select: 'studentId fullName email phone gender currentRoom'
    });
    res.status(200).json(room);
  } catch (error) {
    console.error('Error updating room:', error);
    res.status(error.code === 11000 ? 409 : 500).json({
      message:
        error.code === 11000
          ? 'Room ID đã tồn tại trong hệ thống'
          : error.message
    });
  }
};

export const deleteRoom = async (req, res) => {
  try {
    const room = await Room.findOne({
      roomId: req.params.roomId.toUpperCase()
    });

    if (!room) {
      return res.status(404).json({ message: "Can't find room" });
    }

    await Student.updateMany(
      { currentRoom: room._id },
      { $set: { currentRoom: null } }
    );
    await room.deleteOne();

    res.status(200).json({ message: "Room deleted successfully" });
  } catch (error) {
    console.error('Error deleting room:', error);
    res.status(500).json({ message: error.message });
  }
}; 

export const getRoomById = async (req, res) => {
  try {
    const roomByMongoId = await Room.findById(req.params.roomId)
      .catch(() => null);
    const room = roomByMongoId
      ? await roomByMongoId.populate({
          path: 'students',
          select: 'studentId fullName email phone gender currentRoom'
        })
      : await populateRoomStudents(
          Room.findOne({ roomId: req.params.roomId.toUpperCase() })
        );
    if (!room) {
      return res.status(404).json({ message: "Can't find room" });
    }
    res.status(200).json(room);
  } catch (error) {
    console.error('Error fetching room:', error);
    res.status(500).json({ message: error.message });
  }
};

export const removeStudentFromRoom = async (req, res) => {
  try {
    const room = await Room.findOne({
      roomId: req.params.roomId.toUpperCase()
    });

    if (!room) {
      return res.status(404).json({ message: "Can't find room" });
    }

    const student = await Student.findOne({
      studentId: req.params.studentId.toUpperCase()
    });

    if (!student) {
      return res.status(404).json({ message: "Can't find student" });
    }

    const belongsToRoom =
      student.currentRoom?.toString() === room._id.toString() ||
      room.students.some(
        (studentObjectId) =>
          studentObjectId.toString() === student._id.toString()
      );

    if (!belongsToRoom) {
      return res.status(400).json({
        message: 'Sinh viên không thuộc phòng này'
      });
    }

    student.currentRoom = null;
    room.students.pull(student._id);

    await student.save();
    await room.save();
    await room.populate({
      path: 'students',
      select: 'studentId fullName email phone gender currentRoom'
    });

    res.status(200).json({
      message: 'Đã đưa sinh viên ra khỏi phòng',
      room
    });
  } catch (error) {
    console.error('Error removing student from room:', error);
    res.status(500).json({ message: error.message });
  }
};
