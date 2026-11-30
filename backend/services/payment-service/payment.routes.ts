import { Router } from 'express';
import { processPayment, getPaymentById, refundPayment } from './payment.controller';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', processPayment);
router.get('/:id', getPaymentById);
router.post('/:id/refund', refundPayment);

export default router;
