import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    unique: true,
    sparse: true,
    trim: true,
    uppercase: true
  },
  roomNumber: {
    type: String,
    required: [true, 'Số phòng là bắt buộc'],
    trim: true,
    uppercase: true
  },
  block: {
    type: String,
    required: [true, 'Tên tòa/khu nhà là bắt buộc'],
    trim: true,
    uppercase: true
  },
  type: {
    type: String,
    required: [true, 'Loại phòng là bắt buộc'],
    enum: {
      values: ['4-beds', '6-beds', '8-beds', '10-beds'],
      message: 'Loại phòng phải là 4-beds, 6-beds, 8-beds hoặc 10-beds'
    }
  },
  capacity: {
    type: Number,
    required: true
  },
  currentOccupants: {
    type: Number,
    min: [0, 'Số người hiện tại không thể nhỏ hơn 0'],
    default: 0
  },
  genderAllocation: {
    type: String,
    required: true,
    enum: ['Male', 'Female'],
    default: 'Female'
  },
  pricePerMonth: {
    type: Number,
    required: [true, 'Giá phòng là bắt buộc'],
    min: [0, 'Giá phòng không thể âm']
  },
  status: {
    type: String,
    enum: ['Available', 'Full'],
    default: 'Available'
  },
  students: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student'
    }
  ],
  facilities: [
    {
      type: String,
      trim: true
    }
  ]
}, {
  timestamps: true 
});

// Mongoose Middleware
roomSchema.pre('validate', function() {
  // ID nghiệp vụ của phòng: BLOCK-ROOM, ví dụ B1-101.
  if (this.block && this.roomNumber) {
    this.roomId = `${this.block.trim()}-${this.roomNumber.trim()}`
      .toUpperCase()
      .replace(/\s+/g, '');
  }

  // 1. Tự động áp đặt sức chứa capacity
  if (this.type === '4-beds') this.capacity = 4;
  else if (this.type === '6-beds') this.capacity = 6;
  else if (this.type === '8-beds') this.capacity = 8;
  else if (this.type === '10-beds') this.capacity = 10;
  
  // 2. Đồng bộ số lượng người ở hiện tại với độ dài mảng sinh viên
  if (this.students) {
    this.currentOccupants = this.students.length;
  }
  
  // 3. Kiểm tra logic ràng buộc: Số người ở không được vượt quá sức chứa
  if (this.currentOccupants > this.capacity) {
    this.invalidate('students', 'Số lượng sinh viên vượt quá sức chứa tối đa của phòng!');
  }
  
  // 4. Trạng thái phòng chỉ phụ thuộc sức chứa. Yêu cầu bảo trì
  // không khóa phòng và không ảnh hưởng sinh hoạt/phân phòng.
  if (this.currentOccupants === this.capacity) {
    this.status = 'Full';
  } else {
    this.status = 'Available';
  }

});
const Room = mongoose.model('Room', roomSchema);
export default Room;
