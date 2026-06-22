import MaintenanceRequest from '../models/MaintenanceRequest.js';
import Student from '../models/Student.js';

const populateRequest = [
  {
    path: 'student',
    select: 'studentId fullName email phone'
  },
  {
    path: 'room',
    select: 'roomId roomNumber block'
  }
];

export const getAllMaintenanceRequests = async (req, res) => {
  try {
    const requests = await MaintenanceRequest.find()
      .populate(populateRequest)
      .sort({ createdAt: -1 });

    res.status(200).json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getStudentMaintenanceRequests = async (req, res) => {
  try {
    const student = await Student.findOne({
      studentId: req.params.studentId.toUpperCase()
    });

    if (!student) {
      return res.status(404).json({ message: 'Không tìm thấy sinh viên' });
    }

    const requests = await MaintenanceRequest.find({ student: student._id })
      .populate(populateRequest)
      .sort({ createdAt: -1 });

    res.status(200).json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMaintenanceRequestById = async (req, res) => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id)
      .populate(populateRequest);

    if (!request) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu' });
    }

    res.status(200).json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createMaintenanceRequest = async (req, res) => {
  try {
    const { studentId, title, description } = req.body;
    const student = await Student.findOne({
      studentId: studentId?.toUpperCase()
    });

    if (!student) {
      return res.status(404).json({ message: 'Không tìm thấy sinh viên' });
    }

    if (!student.currentRoom) {
      return res.status(400).json({
        message: 'Sinh viên chưa có phòng nên không thể gửi yêu cầu bảo trì'
      });
    }

    const request = await MaintenanceRequest.create({
      student: student._id,
      room: student.currentRoom,
      title,
      description
    });

    await request.populate(populateRequest);
    res.status(201).json({
      message: 'Gửi yêu cầu bảo trì thành công',
      request
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const message = Object.values(error.errors)
        .map((validationError) => validationError.message)
        .join(', ');
      return res.status(400).json({ message });
    }

    res.status(500).json({ message: error.message });
  }
};

export const startMaintenanceRequest = async (req, res) => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({
        message: 'Chỉ yêu cầu Pending mới có thể chuyển sang Processing'
      });
    }

    request.status = 'Processing';
    request.processingAt = new Date();
    await request.save();
    await request.populate(populateRequest);

    res.status(200).json({
      message: 'Đã tiếp nhận yêu cầu bảo trì',
      request
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const resolveMaintenanceRequest = async (req, res) => {
  try {
    const request = await MaintenanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu' });
    }

    if (request.status !== 'Processing') {
      return res.status(400).json({
        message: 'Chỉ yêu cầu Processing mới có thể hoàn thành'
      });
    }

    request.status = 'Resolved';
    request.resolvedAt = new Date();
    await request.save();
    await request.populate(populateRequest);

    res.status(200).json({
      message: 'Đã hoàn thành sửa chữa',
      request
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const rejectMaintenanceRequest = async (req, res) => {
  try {
    const { rejectionReason } = req.body;

    if (!rejectionReason?.trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập lý do từ chối'
      });
    }

    const request = await MaintenanceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu' });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({
        message: 'Chỉ yêu cầu Pending mới có thể bị từ chối'
      });
    }

    request.status = 'Rejected';
    request.rejectionReason = rejectionReason.trim();
    request.rejectedAt = new Date();
    await request.save();
    await request.populate(populateRequest);

    res.status(200).json({
      message: 'Đã từ chối yêu cầu bảo trì',
      request
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
