import Invoice from '../models/Invoice.js';
import Room from '../models/Room.js';
import Student from '../models/Student.js';

const populateRoom = {
  path: 'room',
  select: 'roomId roomNumber block pricePerMonth'
};

const findRoom = async (roomIdentifier) => {
  if (!roomIdentifier) return null;

  const roomById = await Room.findById(roomIdentifier).catch(() => null);
  if (roomById) return roomById;

  return Room.findOne({ roomId: roomIdentifier.toUpperCase() });
};

const getErrorResponse = (error) => {
  if (error.code === 11000) {
    return {
      status: 409,
      message: 'Phòng đã có hóa đơn cho tháng hoặc kỳ này'
    };
  }

  if (error.name === 'ValidationError') {
    return {
      status: 400,
      message: Object.values(error.errors)
        .map((validationError) => validationError.message)
        .join(', ')
    };
  }

  return { status: 500, message: error.message };
};

export const getAllInvoices = async (req, res) => {
  try {
    const invoices = await Invoice.find()
      .populate(populateRoom)
      .sort({ year: -1, month: -1, createdAt: -1 });

    res.status(200).json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInvoiceById = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate(populateRoom);

    if (!invoice) {
      return res.status(404).json({ message: "Can't find invoice" });
    }

    res.status(200).json(invoice);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInvoiceByRoomMonthYear = async (req, res) => {
  try {
    const { roomId, month, year } = req.params;
    const room = await findRoom(roomId);

    if (!room) {
      return res.status(404).json({ message: "Can't find room" });
    }

    const invoice = await Invoice.findOne({
      room: room._id,
      invoiceType: 'Monthly Utilities',
      month: Number(month),
      year: Number(year)
    }).populate(populateRoom);

    if (!invoice) {
      return res.status(404).json({ message: "Can't find invoice" });
    }

    res.status(200).json(invoice);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInvoicesByRoom = async (req, res) => {
  try {
    const room = await findRoom(req.params.roomId);

    if (!room) {
      return res.status(404).json({ message: "Can't find room" });
    }

    const invoices = await Invoice.find({ room: room._id })
      .populate(populateRoom)
      .sort({ status: -1, createdAt: -1 });

    res.status(200).json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getStudentUnpaidInvoiceCount = async (req, res) => {
  try {
    const student = await Student.findOne({
      studentId: req.params.studentId.toUpperCase()
    });

    if (!student) {
      return res.status(404).json({ message: "Can't find student" });
    }

    if (!student.currentRoom) {
      return res.status(200).json({ count: 0 });
    }

    const count = await Invoice.countDocuments({
      room: student.currentRoom,
      status: 'Unpaid'
    });

    res.status(200).json({ count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const remindInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate(populateRoom);

    if (!invoice) {
      return res.status(404).json({ message: "Can't find invoice" });
    }

    if (invoice.status === 'Paid') {
      return res.status(400).json({
        message: 'Hóa đơn đã thanh toán, không thể gửi nhắc nhở'
      });
    }

    invoice.reminderActive = true;
    invoice.remindedAt = new Date();
    await invoice.save();

    res.status(200).json({
      message: 'Đã gửi nhắc nhở thanh toán cho phòng',
      invoice
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createInvoice = async (req, res) => {
  try {
    const {
      room,
      invoiceType,
      term,
      month,
      year,
      electricityUsageKwh = 0,
      waterUsageM3 = 0,
      otherFees = 0,
      otherFeesDescription = '',
      status = 'Unpaid'
    } = req.body;

    const selectedRoom = await findRoom(room);

    if (!selectedRoom) {
      return res.status(404).json({ message: "Can't find room" });
    }

    if (!['Room Term', 'Monthly Utilities'].includes(invoiceType)) {
      return res.status(400).json({
        message: 'Loại hóa đơn không hợp lệ'
      });
    }

    const invoice = await Invoice.create({
      room: selectedRoom._id,
      invoiceType,
      term: invoiceType === 'Room Term' ? term : null,
      month,
      year,
      roomPricePerMonth: selectedRoom.pricePerMonth,
      electricityUsageKwh,
      waterUsageM3,
      otherFees,
      otherFeesDescription,
      status
    });

    await invoice.populate(populateRoom);
    res.status(201).json(invoice);
  } catch (error) {
    const response = getErrorResponse(error);
    res.status(response.status).json({ message: response.message });
  }
};

export const updateInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);

    if (!invoice) {
      return res.status(404).json({ message: "Can't find invoice" });
    }

    const {
      room,
      invoiceType,
      term,
      month,
      year,
      electricityUsageKwh,
      waterUsageM3,
      otherFees,
      otherFeesDescription,
      status
    } = req.body;

    let selectedRoom = await Room.findById(invoice.room);

    if (!selectedRoom && !room) {
      return res.status(404).json({
        message: 'Phòng của hóa đơn không còn tồn tại'
      });
    }

    if (room && room.toString() !== invoice.room.toString()) {
      selectedRoom = await findRoom(room);

      if (!selectedRoom) {
        return res.status(404).json({ message: "Can't find room" });
      }

      invoice.room = selectedRoom._id;
    }

    if (invoiceType !== undefined) invoice.invoiceType = invoiceType;
    if (term !== undefined) invoice.term = term;
    if (month !== undefined) invoice.month = month;
    if (year !== undefined) invoice.year = year;
    if (electricityUsageKwh !== undefined) {
      invoice.electricityUsageKwh = electricityUsageKwh;
    }
    if (waterUsageM3 !== undefined) {
      invoice.waterUsageM3 = waterUsageM3;
    }
    if (otherFees !== undefined) invoice.otherFees = otherFees;
    if (otherFeesDescription !== undefined) {
      invoice.otherFeesDescription = otherFeesDescription;
    }
    if (status !== undefined) invoice.status = status;

    // Luôn lấy lại giá hiện tại từ bảng Room, không nhận roomFee từ client.
    invoice.roomPricePerMonth = selectedRoom.pricePerMonth;

    await invoice.save();
    await invoice.populate(populateRoom);
    res.status(200).json(invoice);
  } catch (error) {
    const response = getErrorResponse(error);
    res.status(response.status).json({ message: response.message });
  }
};

export const deleteInvoice = async (req, res) => {
  try {
    const deletedInvoice = await Invoice.findByIdAndDelete(req.params.id);

    if (!deletedInvoice) {
      return res.status(404).json({ message: "Can't find invoice" });
    }

    res.status(200).json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
