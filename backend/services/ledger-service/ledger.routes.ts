import { Router, Request, Response, NextFunction } from 'express';
import { LedgerService } from './ledger.service';
import { sendSuccess } from '../../shared/utils/response';
import { authenticate } from '../../shared/middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const entries = await LedgerService.getAllEntries();
    return sendSuccess(res, { entries });
  } catch (err) {
    next(err);
  }
});

router.get('/payment/:paymentId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const entries = await LedgerService.getEntriesByPaymentId(req.params.paymentId);
    return sendSuccess(res, { entries });
  } catch (err) {
    next(err);
  }
});

export default router;
