import Student from '../models/Student.js';
import Room from '../models/Room.js';

// Loại bỏ trường nhạy cảm trước khi trả dữ liệu ra API.
const sanitizeStudent = (studentDoc) => {
  if (!studentDoc) return null;
  const student = studentDoc.toObject ? studentDoc.toObject() : studentDoc;
  delete student.password_hash;
  return student;
};

const getRoomForAssignment = async (roomId, student) => {
  if (!roomId) return null;

  const room = await Room.findById(roomId);

  if (!room) {
    const error = new Error('Phòng được chọn không tồn tại');
    error.statusCode = 404;
    throw error;
  }

  const alreadyAssigned = room.students.some(
    (studentId) => studentId.toString() === student._id.toString()
  );

  if (!alreadyAssigned && room.students.length >= room.capacity) {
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

  return room;
};

const syncStudentRoom = async (student, previousRoomId) => {
  const nextRoomId = student.currentRoom?.toString() || null;
  const oldRoomId = previousRoomId?.toString() || null;

  const nextRoom = await getRoomForAssignment(nextRoomId, student);

  if (nextRoomId === oldRoomId) {
    if (nextRoom) {
      nextRoom.students.addToSet(student._id);
      await nextRoom.save();
    }
    return;
  }

  if (oldRoomId) {
    const oldRoom = await Room.findById(oldRoomId);

    if (oldRoom) {
      oldRoom.students.pull(student._id);
      await oldRoom.save();
    }
  }

  if (nextRoom) {
    nextRoom.students.addToSet(student._id);
    await nextRoom.save();
  }
};

export const getAllStudents = async (req, res) => {
  try {
    // Không trả password ra ngoài để tránh lộ dữ liệu đăng nhập.
    const students = await Student.find().select('-password_hash');
    res.status(200).json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getStudentByStudentId = async (req, res) => {
  try {
    const student = await Student.findOne({ studentId: req.params.studentId }).select('-password_hash');

    if (!student) {
      return res.status(404).json({ message: "Can't find student" });
    }

    res.status(200).json(student);
  } catch (error) {
    console.error('Error fetching student:', error);
    res.status(500).json({ message: error.message });
  }
};

export const createStudent = async (req, res) => {
  try {
    const { studentId, password, fullName, email, phone, gender, currentRoom } = req.body;

    // studentId là mã định danh duy nhất của sinh viên.
    const newStudent = new Student({
      studentId,
      password_hash: password,
      fullName,
      email,
      phone,
      gender,
      currentRoom
    });

    await newStudent.validate();
    await getRoomForAssignment(currentRoom, newStudent);

    const savedStudent = await newStudent.save();
    await syncStudentRoom(savedStudent, null);
    res.status(201).json(sanitizeStudent(savedStudent));
  } catch (error) {
    console.error('Error creating student:', error);
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

export const updateStudent = async (req, res) => {
  try {
    const { fullName, email, phone, gender, currentRoom } = req.body;
    const student = await Student.findOne({ studentId: req.params.studentId });

    if (!student) {
      return res.status(404).json({ message: "Can't find student" });
    }

    const previousRoomId = student.currentRoom;

    student.fullName = fullName;
    student.email = email;
    student.phone = phone;
    student.gender = gender;
    student.currentRoom = currentRoom || null;

    await student.validate();
    await getRoomForAssignment(student.currentRoom, student);
    await syncStudentRoom(student, previousRoomId);
    await student.save();

    res.status(200).json(sanitizeStudent(student));
  } catch (error) {
    console.error('Error updating student:', error);
    res.status(error.statusCode || 500).json({ message: error.message });
  }
};

export const deleteStudent = async (req, res) => {
  try {
    const deletedStudent = await Student.findOne({
      studentId: req.params.studentId
    });

    if (!deletedStudent) {
      return res.status(404).json({ message: "Can't find student" });
    }

    if (deletedStudent.currentRoom) {
      const room = await Room.findById(deletedStudent.currentRoom);

      if (room) {
        room.students.pull(deletedStudent._id);
        await room.save();
      }
    }

    await deletedStudent.deleteOne();

    res.status(200).json({ message: 'Student deleted successfully' });
  } catch (error) {
    console.error('Error deleting student:', error);
    res.status(500).json({ message: error.message });
  }
};
