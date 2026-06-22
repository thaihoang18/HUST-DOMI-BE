import mongoose from 'mongoose';

export const ELECTRICITY_UNIT_PRICE = 2200;
export const WATER_UNIT_PRICE = 15000;
export const ROOM_FEE_TERM_MONTHS = 5;

const invoiceSchema = new mongoose.Schema({
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },

  invoiceType: {
    type: String,
    enum: ['Room Term', 'Monthly Utilities'],
    required: true,
    default: 'Monthly Utilities'
  },

  // Chỉ dùng cho hóa đơn tiền phòng, ví dụ: "Kỳ 1 - 2026".
  term: {
    type: String,
    trim: true,
    default: null,
    required: function() {
      return this.invoiceType === 'Room Term';
    }
  },

  // Chỉ dùng cho hóa đơn điện nước hàng tháng.
  month: {
    type: Number,
    default: null,
    min: 1,
    max: 12,
    required: function() {
      return this.invoiceType === 'Monthly Utilities';
    }
  },
  year: {
    type: Number,
    default: null,
    required: function() {
      return this.invoiceType === 'Monthly Utilities';
    }
  },
  roomPricePerMonth: {
    type: Number,
    required: true,
    min: 0
  },
  roomFeeMonths: {
    type: Number,
    default: ROOM_FEE_TERM_MONTHS,
    immutable: true
  },
  roomFee: {
    type: Number,
    default: 0,
    min: 0
  },

  // Người dùng nhập số tiêu thụ, hệ thống tự tính thành tiền.
  electricityUsageKwh: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  electricityUnitPrice: {
    type: Number,
    default: ELECTRICITY_UNIT_PRICE,
    immutable: true
  },
  electricityFee: {
    type: Number,
    default: 0,
    min: 0
  },

  waterUsageM3: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },
  waterUnitPrice: {
    type: Number,
    default: WATER_UNIT_PRICE,
    immutable: true
  },
  waterFee: {
    type: Number,
    default: 0,
    min: 0
  },

  otherFees: {
    type: Number,
    default: 0,
    min: 0
  },
  otherFeesDescription: {
    type: String,
    trim: true,
    default: '',
    validate: {
      validator(value) {
        return this.otherFees <= 0 || Boolean(value?.trim());
      },
      message: 'Vui lòng ghi rõ nội dung chi phí phát sinh'
    }
  },
  monthlyAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  totalAmount: {
    type: Number,
    required: true,
    default: 0,
    min: 0
  },

  status: {
    type: String,
    enum: ['Unpaid', 'Paid'],
    default: 'Unpaid'
  },
  paidAt: {
    type: Date,
    default: null
  },
  reminderActive: {
    type: Boolean,
    default: false
  },
  remindedAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

invoiceSchema.pre('validate', function() {
  this.electricityUnitPrice = ELECTRICITY_UNIT_PRICE;
  this.waterUnitPrice = WATER_UNIT_PRICE;
  this.roomFeeMonths = ROOM_FEE_TERM_MONTHS;

  if (this.invoiceType === 'Room Term') {
    this.month = null;
    this.year = null;
    this.roomFee = this.roomPricePerMonth * ROOM_FEE_TERM_MONTHS;
    this.electricityUsageKwh = 0;
    this.electricityFee = 0;
    this.waterUsageM3 = 0;
    this.waterFee = 0;
    this.otherFees = 0;
    this.otherFeesDescription = '';
    this.monthlyAmount = 0;
    this.totalAmount = this.roomFee;
  } else {
    this.term = null;
    this.roomFee = 0;
    this.electricityFee =
      this.electricityUsageKwh * ELECTRICITY_UNIT_PRICE;
    this.waterFee = this.waterUsageM3 * WATER_UNIT_PRICE;
    this.monthlyAmount =
      this.electricityFee + this.waterFee + this.otherFees;
    this.totalAmount = this.monthlyAmount;
  }

  if (this.status === 'Paid' && !this.paidAt) {
    this.paidAt = new Date();
  }

  if (this.status === 'Unpaid') {
    this.paidAt = null;
  }

  if (this.status === 'Paid') {
    this.reminderActive = false;
  }
});

invoiceSchema.index(
  { room: 1, month: 1, year: 1 },
  {
    unique: true,
    partialFilterExpression: { invoiceType: 'Monthly Utilities' }
  }
);

invoiceSchema.index(
  { room: 1, term: 1 },
  {
    unique: true,
    partialFilterExpression: { invoiceType: 'Room Term' }
  }
);

const Invoice = mongoose.model('Invoice', invoiceSchema);
export default Invoice;
