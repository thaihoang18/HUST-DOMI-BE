import mongoose from 'mongoose';

const maintenanceRequestSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Tiêu đề yêu cầu là bắt buộc'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Mô tả sự cố là bắt buộc'],
    trim: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Processing', 'Resolved', 'Rejected'],
    default: 'Pending'
  },
  rejectionReason: {
    type: String,
    trim: true,
    default: ''
  },
  processingAt: {
    type: Date,
    default: null
  },
  resolvedAt: {
    type: Date,
    default: null
  },
  rejectedAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

const MaintenanceRequest = mongoose.model(
  'MaintenanceRequest',
  maintenanceRequestSchema
);

export default MaintenanceRequest;
