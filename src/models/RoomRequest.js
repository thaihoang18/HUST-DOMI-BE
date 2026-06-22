import mongoose from 'mongoose';

const roomRequestSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  type: {
    type: String,
    enum: ['Dormitory Entry', 'Room Change', 'Dormitory Exit'],
    required: [true, 'Loại yêu cầu là bắt buộc']
  },
  requestedRoom: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    default: null,
    required: function() {
      return this.type !== 'Dormitory Exit';
    }
  },
  previousRoom: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    default: null
  },
  reason: {
    type: String,
    required: [true, 'Lý do là bắt buộc'],
    trim: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending'
  },
  rejectionReason: {
    type: String,
    trim: true,
    default: ''
  },
  reviewedAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

const RoomRequest = mongoose.model('RoomRequest', roomRequestSchema);
export default RoomRequest;
