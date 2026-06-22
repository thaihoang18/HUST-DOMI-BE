import express from 'express';
import roomRoutes from './routes/roomRoutes.js';
import authRoutes from './routes/authRoutes.js';
import roomRequestRoutes from './routes/roomRequestRoutes.js';
import maintenanceRequestRoutes from './routes/maintenanceRequestRoutes.js';
import invoiceRoutes from './routes/invoiceRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { connectDB } from './config/db.js';
import Room from './models/Room.js';
import Invoice from './models/Invoice.js';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const PORT = process.env.PORT || 5001;


const app = express();
app.use(cors({"origin": "http://localhost:5173"}));
app.use(express.json());
app.use('/api/rooms', roomRoutes);

app.use('/auth', authRoutes);
app.use('/api/room-requests', roomRequestRoutes);
app.use('/api/maintenance', maintenanceRequestRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/admins', adminRoutes);

connectDB()
  .then(async () => {
    // Maintenance là yêu cầu sửa chữa, không còn là trạng thái khóa phòng.
    await Room.updateMany(
      { status: 'Maintenance' },
      { $set: { status: 'Available' } }
    );

    // Gỡ index unique cũ của roomNumber và tạo index unique cho roomId.
    await Room.syncIndexes();

    // Chuyển dữ liệu hóa đơn cũ sang hai loại hóa đơn mới.
    await Invoice.collection.updateMany(
      {
        invoiceType: { $exists: false },
        $or: [
          { includeRoomFee: true },
          { roomFee: { $gt: 0 } }
        ]
      },
      [
        {
          $set: {
            invoiceType: 'Room Term',
            term: {
              $concat: [
                'Kỳ tiền phòng ',
                { $toString: { $ifNull: ['$month', ''] } },
                '/',
                { $toString: { $ifNull: ['$year', ''] } }
              ]
            },
            month: null,
            year: null,
            electricityUsageKwh: 0,
            electricityFee: 0,
            waterUsageM3: 0,
            waterFee: 0,
            otherFees: 0,
            otherFeesDescription: '',
            monthlyAmount: 0,
            totalAmount: '$roomFee'
          }
        }
      ]
    );
    await Invoice.collection.updateMany(
      { invoiceType: { $exists: false } },
      {
        $set: {
          invoiceType: 'Monthly Utilities',
          term: null
        }
      }
    );
    await Invoice.syncIndexes();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Failed to connect to MongoDB:', error);
  });
