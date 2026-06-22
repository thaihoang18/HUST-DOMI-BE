import express from 'express';
import {
  createInvoice,
  deleteInvoice,
  getAllInvoices,
  getInvoiceById,
  getInvoicesByRoom,
  getInvoiceByRoomMonthYear,
  getStudentUnpaidInvoiceCount,
  remindInvoice,
  updateInvoice
} from '../controllers/invoiceControllers.js';

const router = express.Router();

router.get('/', getAllInvoices);
router.get(
  '/student/:studentId/unpaid-count',
  getStudentUnpaidInvoiceCount
);
router.get('/room/:roomId', getInvoicesByRoom);
router.get('/room/:roomId/:month/:year', getInvoiceByRoomMonthYear);
router.get('/:id', getInvoiceById);
router.post('/', createInvoice);
router.patch('/:id/remind', remindInvoice);
router.put('/:id', updateInvoice);
router.delete('/:id', deleteInvoice);

export default router;
