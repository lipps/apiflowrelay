import express from 'express';
import { createTicket, getTickets, getTicketById, replyToTicket, updateTicketStatus, assignTicket, getAllTickets } from '../controllers/ticketController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/authorize.js';

const router = express.Router();

router.post('/', authenticate, createTicket);
router.get('/', authenticate, getTickets);
router.get('/:ticketId', authenticate, getTicketById);
router.post('/:ticketId/reply', authenticate, replyToTicket);

router.use(authorize('admin', 'support'));

router.put('/:ticketId/status', updateTicketStatus);
router.post('/:ticketId/assign', assignTicket);
router.get('/admin/all', getAllTickets);

export default router;
