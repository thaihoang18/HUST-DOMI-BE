import RoomRequest from '../models/RoomRequest.js';
import Room from '../models/Room.js';
import Student from '../models/Student.js';

const requestPopulate = [
  {
    path: 'student',
    select: 'studentId fullName email phone gender currentRoom'
  },
  {
    path: 'requestedRoom',
    select: 'roomId roomNumber block type capacity currentOccupants status'
  },
  {
    path: 'previousRoom',
    select: 'roomId roomNumber block'
  }
];

const validateRequestedRoom = (room, student) => {
  if (!room) {
    const error = new Error('Phòng yêu cầu không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  if (room.students.length >= room.capacity) {
    const error = new Error('Phòng đã đủ số lượng sinh viên');
    error.statusCode = 400;
    throw error;
  }

  if (
    room.genderAllocation !== 'All' &&
    room.genderAllocation !== student.gender
  ) {
    const error = new Error('Giới tính sinh viên không phù hợp với phòng');
    error.statusCode = 400;
    throw error;
  }
};

export const getAllRoomRequests = async (req, res) => {
  try {
    const requests = await RoomRequest.find()
      .populate(requestPopulate)
      .sort({ createdAt: -1 });

    res.status(200).json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getStudentRoomRequests = async (req, res) => {
  try {
    const student = await Student.findOne({
      studentId: req.params.studentId.toUpperCase()
    });

    if (!student) {
      return res.status(404).json({ message: 'Không tìm thấy sinh viên' });
    }

    const requests = await RoomRequest.find({ student: student._id })
      .populate(requestPopulate)
      .sort({ createdAt: -1 });

    res.status(200).json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createRoomRequest = async (req, res) => {
  try {
    const { studentId, type, requestedRoom, reason } = req.body;
    const student = await Student.findOne({
      studentId: studentId?.toUpperCase()
    });

    if (!student) {
      return res.status(404).json({ message: 'Không tìm thấy sinh viên' });
    }

    if (
      !['Dormitory Entry', 'Room Change', 'Dormitory Exit'].includes(type)
    ) {
      return res.status(400).json({ message: 'Loại yêu cầu không hợp lệ' });
    }

    if (!student.currentRoom && type !== 'Dormitory Entry') {
      return res.status(400).json({
        message: 'Sinh viên chưa có phòng chỉ có thể xin vào ký túc xá'
      });
    }

    if (
      student.currentRoom &&
      !['Room Change', 'Dormitory Exit'].includes(type)
    ) {
      return res.status(400).json({
        message: 'Sinh viên đã có phòng chỉ có thể đổi phòng hoặc chuyển ra'
      });
    }

    if (
      type !== 'Dormitory Exit' &&
      student.currentRoom?.toString() === requestedRoom
    ) {
      return res.status(400).json({
        message: 'Phòng yêu cầu phải khác phòng hiện tại'
      });
    }

    const hasPendingRequest = await RoomRequest.exists({
      student: student._id,
      status: 'Pending'
    });

    if (hasPendingRequest) {
      return res.status(409).json({
        message: 'Bạn đang có một yêu cầu chờ xử lý'
      });
    }

    let room = null;

    if (type !== 'Dormitory Exit') {
      room = await Room.findById(requestedRoom);
      validateRequestedRoom(room, student);
    }

    const request = await RoomRequest.create({
      student: student._id,
      type,
      requestedRoom: room?._id || null,
      previousRoom: student.currentRoom || null,
      reason
    });

    await request.populate(requestPopulate);
    res.status(201).json({
      message: 'Gửi yêu cầu thành công',
      request
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

export const approveRoomRequest = async (req, res) => {
  try {
    const request = await RoomRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({ message: 'Yêu cầu đã được xử lý' });
    }

    const student = await Student.findById(request.student);
    const requestedRoom =
      request.type === 'Dormitory Exit'
        ? null
        : await Room.findById(request.requestedRoom);

    if (!student) {
      return res.status(404).json({ message: 'Không tìm thấy sinh viên' });
    }

    if (request.type === 'Dormitory Entry' && student.currentRoom) {
      return res.status(400).json({
        message: 'Sinh viên hiện đã có phòng, không thể duyệt yêu cầu vào KTX'
      });
    }

    if (
      ['Room Change', 'Dormitory Exit'].includes(request.type) &&
      !student.currentRoom
    ) {
      return res.status(400).json({
        message: 'Sinh viên hiện không có phòng để thực hiện yêu cầu này'
      });
    }

    if (request.type === 'Dormitory Exit') {
      request.requestedRoom = null;
    } else {
      validateRequestedRoom(requestedRoom, student);

      if (student.currentRoom?.toString() === requestedRoom._id.toString()) {
        return res.status(400).json({
          message: 'Sinh viên hiện đã ở phòng được yêu cầu'
        });
      }
    }

    const previousRoomId = student.currentRoom;

    if (previousRoomId) {
      const previousRoom = await Room.findById(previousRoomId);
      if (previousRoom) {
        previousRoom.students.pull(student._id);
        await previousRoom.save();
      }
    }

    if (requestedRoom) {
      requestedRoom.students.addToSet(student._id);
      await requestedRoom.save();
    }

    student.currentRoom = requestedRoom?._id || null;
    await student.save();

    request.previousRoom = previousRoomId || null;
    request.status = 'Approved';
    request.reviewedAt = new Date();
    request.rejectionReason = '';
    await request.save();
    await request.populate(requestPopulate);

    res.status(200).json({
      message: 'Đã duyệt yêu cầu và cập nhật phòng',
      request
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

export const rejectRoomRequest = async (req, res) => {
  try {
    const { rejectionReason } = req.body;

    if (!rejectionReason?.trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập lý do từ chối'
      });
    }

    const request = await RoomRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({ message: 'Yêu cầu đã được xử lý' });
    }

    request.status = 'Rejected';
    request.rejectionReason = rejectionReason.trim();
    request.reviewedAt = new Date();
    await request.save();
    await request.populate(requestPopulate);

    res.status(200).json({
      message: 'Đã từ chối yêu cầu',
      request
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
