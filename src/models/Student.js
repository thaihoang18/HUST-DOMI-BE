import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: [true, 'Mã số sinh viên là bắt buộc'],
    unique: true,
    trim: true,
    uppercase: true
  },
  password_hash: {
    type: String,
    required: [true, 'Mật khẩu là bắt buộc']
  },
  fullName: {
    type: String,
    required: [true, 'Họ tên là bắt buộc'],
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    trim: true
  },
  gender: {
    type: String,
    enum: ['Male', 'Female'],
    required: [true, 'Giới tính là bắt buộc để xếp phòng'] 
  },
  currentRoom: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    default: null
  }
}, { timestamps: true });

const Student = mongoose.model('Student', studentSchema);
export default Student;
