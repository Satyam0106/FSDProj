import { Router, Request, Response, NextFunction } from 'express';
import { NotificationService } from './notification.service';
import { sendSuccess } from '../../shared/utils/response';
import { authenticate } from '../../shared/middleware/auth.middleware';
import { UnauthorizedError } from '../../shared/errors';

const router = Router();

router.use(authenticate);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const data = await NotificationService.getUserNotifications(req.user.userId);
    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    await NotificationService.markAsRead(req.params.id, req.user.userId);
    return sendSuccess(res, { read: true }, 'Notification marked as read');
  } catch (err) {
    next(err);
  }
});

router.patch('/read-all', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    await NotificationService.markAllAsRead(req.user.userId);
    return sendSuccess(res, { allRead: true }, 'All notifications marked as read');
  } catch (err) {
    next(err);
  }
});

export default router;
