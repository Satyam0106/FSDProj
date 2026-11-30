import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { InventoryService } from './inventory.service';
import { sendSuccess } from '../../shared/utils/response';

const router = Router();

const checkBatchSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string().uuid(),
      quantity: z.number().int().positive(),
    })
  ),
});

router.get('/:productId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await InventoryService.getProductStock(req.params.productId);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
});

router.post('/check', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validated = checkBatchSchema.parse(req.body);
    const result = await InventoryService.checkAvailability(validated.items);
    return sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

export default router;
