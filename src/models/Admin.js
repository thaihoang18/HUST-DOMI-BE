import mongoose from 'mongoose';

const adminSchema = new mongoose.Schema({
  teacherId: {
    type: String,
    required: [true, 'Mã giảng viên/Mã nhân sự là bắt buộc'],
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
  department: {
    type: String,
    trim: true,
    default: 'Ban quản lý KTX'
  }
}, { timestamps: true });

const Admin = mongoose.model('Admin', adminSchema);
export default Admin;
