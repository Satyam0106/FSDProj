import { prisma } from '../../shared/database/prisma';
import { onEvent, TOPICS } from '../../shared/kafka/kafka';
import { NotificationType, NotificationStatus } from '@prisma/client';

export class NotificationService {
  public static async createNotification(data: {
    userId: string;
    orderId?: string;
    type: NotificationType;
    message: string;
  }) {
    console.log(`🔔 Notification Service: Creating [${data.type}] for user ${data.userId}`);
    return prisma.notification.create({
      data: {
        user_id: data.userId,
        order_id: data.orderId,
        type: data.type,
        message: data.message,
        status: NotificationStatus.UNREAD,
      },
    });
  }

  public static async getUserNotifications(userId: string) {
    const notifications = await prisma.notification.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
      take: 50,
    });

    const unreadCount = await prisma.notification.count({
      where: { user_id: userId, status: NotificationStatus.UNREAD },
    });

    return {
      notifications: notifications.map((n) => ({
        id: n.id,
        userId: n.user_id,
        orderId: n.order_id,
        type: n.type,
        message: n.message,
        status: n.status,
        createdAt: n.created_at,
      })),
      unreadCount,
    };
  }

  public static async markAsRead(notificationId: string, userId: string) {
    return prisma.notification.updateMany({
      where: { id: notificationId, user_id: userId },
      data: { status: NotificationStatus.READ },
    });
  }

  public static async markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: { user_id: userId, status: NotificationStatus.UNREAD },
      data: { status: NotificationStatus.READ },
    });
  }
}

// ---------------------------------------------------------------------------
// Kafka Event Handlers for Notifications
// ---------------------------------------------------------------------------

onEvent(TOPICS.PAYMENT_SUCCESS, async (eventData: any) => {
  try {
    const { userId, orderId, amount } = eventData;
    if (!userId) return;

    const formattedAmount = (amount / 100).toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    });

    await NotificationService.createNotification({
      userId,
      orderId,
      type: NotificationType.PAYMENT_SUCCESS,
      message: `Your payment of ${formattedAmount} was captured successfully.`,
    });
  } catch (err: any) {
    console.error('❌ Error creating notification on payment.success:', err.message);
  }
});

onEvent(TOPICS.PAYMENT_FAILED, async (eventData: any) => {
  try {
    const { userId, orderId, errorMessage } = eventData;
    if (!userId) return;

    await NotificationService.createNotification({
      userId,
      orderId,
      type: NotificationType.PAYMENT_FAILED,
      message: `Payment failed for order: ${errorMessage || 'Declined by payment simulator'}.`,
    });
  } catch (err: any) {
    console.error('❌ Error creating notification on payment.failed:', err.message);
  }
});

onEvent(TOPICS.ORDER_CONFIRMED, async (eventData: any) => {
  try {
    const { orderId } = eventData;
    if (!orderId) return;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return;

    await NotificationService.createNotification({
      userId: order.user_id,
      orderId,
      type: NotificationType.ORDER_CONFIRMED,
      message: `Order #${orderId.slice(0, 8).toUpperCase()} has been confirmed and is preparing to ship!`,
    });
  } catch (err: any) {
    console.error('❌ Error creating notification on order.confirmed:', err.message);
  }
});
