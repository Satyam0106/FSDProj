import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../shared/database/prisma';
import { sendSuccess } from '../../shared/utils/response';
import { NotFoundError, ValidationError, UnauthorizedError } from '../../shared/errors';
import { InventoryService } from '../inventory-service/inventory.service';
import { publishEvent, TOPICS, onEvent } from '../../shared/kafka/kafka';
import { OrderStatus, Role } from '@prisma/client';

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid('Valid product UUID is required'),
        quantity: z.number().int().positive('Quantity must be greater than zero'),
      })
    )
    .min(1, 'Order must contain at least one item'),
  shippingAddress: z.object({
    name: z.string().min(2),
    street: z.string().min(3),
    city: z.string().min(2),
    state: z.string().min(2),
    postalCode: z.string().min(4),
    country: z.string().default('IN'),
    phone: z.string().min(7),
  }),
});

export async function createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required to create an order');
    }

    const validated = createOrderSchema.parse(req.body);

    // 1. Fetch product prices from DB (never trust client amounts)
    const productIds = validated.items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== productIds.length) {
      throw new ValidationError('One or more products in the order do not exist');
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Calculate item prices and total order amount in paise
    let totalAmount = 0;
    const orderItemsData = validated.items.map((item) => {
      const product = productMap.get(item.productId)!;
      const unitPrice = product.price; // paise
      totalAmount += unitPrice * item.quantity;
      return {
        productId: item.productId,
        quantity: item.quantity,
        unitPrice,
      };
    });

    // 2. Perform transaction: reserve inventory & create order
    const createdOrder = await prisma.$transaction(async (tx) => {
      // Reserve inventory
      await InventoryService.reserveStock(
        validated.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        tx
      );

      // Create order and order items
      const order = await tx.order.create({
        data: {
          user_id: req.user!.userId,
          total_amount: totalAmount,
          currency: 'INR',
          status: OrderStatus.PENDING,
          shipping_address: validated.shippingAddress,
          order_items: {
            create: orderItemsData.map((item) => ({
              product_id: item.productId,
              quantity: item.quantity,
              unit_price: item.unitPrice,
            })),
          },
        },
        include: {
          order_items: {
            include: {
              product: {
                select: {
                  name: true,
                  image_url: true,
                  category: true,
                },
              },
            },
          },
        },
      });

      return order;
    });

    // 3. Publish asynchronous Kafka events
    await publishEvent(TOPICS.ORDER_CREATED, {
      orderId: createdOrder.id,
      userId: createdOrder.user_id,
      totalAmount: createdOrder.total_amount,
      currency: createdOrder.currency,
    });

    await publishEvent(TOPICS.INVENTORY_RESERVED, {
      orderId: createdOrder.id,
      items: validated.items,
    });

    return sendSuccess(
      res,
      {
        order: {
          id: createdOrder.id,
          userId: createdOrder.user_id,
          totalAmount: createdOrder.total_amount,
          currency: createdOrder.currency,
          status: createdOrder.status,
          shippingAddress: createdOrder.shipping_address,
          items: createdOrder.order_items.map((item) => ({
            id: item.id,
            productId: item.product_id,
            productName: item.product.name,
            imageUrl: item.product.image_url,
            category: item.product.category,
            quantity: item.quantity,
            unitPrice: item.unit_price,
          })),
          createdAt: createdOrder.created_at,
        },
      },
      'Order created and inventory reserved',
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function getOrders(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const whereClause =
      req.user.role === Role.ADMIN ? {} : { user_id: req.user.userId };

    const orders = await prisma.order.findMany({
      where: whereClause,
      orderBy: { created_at: 'desc' },
      include: {
        order_items: {
          include: {
            product: {
              select: {
                name: true,
                image_url: true,
              },
            },
          },
        },
        payments: {
          select: {
            id: true,
            status: true,
            provider: true,
            transaction_hash: true,
            created_at: true,
          },
        },
      },
    });

    const formatted = orders.map((o) => ({
      id: o.id,
      userId: o.user_id,
      totalAmount: o.total_amount,
      currency: o.currency,
      status: o.status,
      itemsCount: o.order_items.reduce((acc, curr) => acc + curr.quantity, 0),
      items: o.order_items.map((i) => ({
        id: i.id,
        productId: i.product_id,
        name: i.product.name,
        imageUrl: i.product.image_url,
        quantity: i.quantity,
        unitPrice: i.unit_price,
      })),
      payments: o.payments,
      createdAt: o.created_at,
    }));

    return sendSuccess(res, { orders: formatted });
  } catch (err) {
    next(err);
  }
}

export async function getOrderById(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        order_items: {
          include: {
            product: true,
          },
        },
        payments: {
          include: {
            payment_attempts: true,
            ledger_entries: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundError(`Order with ID ${id} not found`);
    }

    if (req.user.role !== Role.ADMIN && order.user_id !== req.user.userId) {
      throw new UnauthorizedError('You are not authorized to view this order');
    }

    return sendSuccess(res, { order });
  } catch (err) {
    next(err);
  }
}

// ---------------------------------------------------------------------------
// Kafka Event Handlers for Order Lifecycle Coordination
// ---------------------------------------------------------------------------

onEvent(TOPICS.PAYMENT_SUCCESS, async (eventData: any) => {
  try {
    const { orderId } = eventData;
    if (!orderId) return;

    console.log(`📦 Order Service: Processing payment.success for order ${orderId}`);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { order_items: true },
    });

    if (!order) return;

    await prisma.$transaction(async (tx) => {
      // Update order to CONFIRMED
      await tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.CONFIRMED },
      });

      // Confirm inventory (reserved -> sold)
      await InventoryService.confirmStock(
        order.order_items.map((i) => ({ productId: i.product_id, quantity: i.quantity })),
        tx
      );
    });

    await publishEvent(TOPICS.ORDER_CONFIRMED, { orderId });
    console.log(`✅ Order ${orderId} CONFIRMED and inventory converted to sold.`);
  } catch (err: any) {
    console.error('❌ Error handling payment.success in Order Service:', err.message);
  }
});

onEvent(TOPICS.PAYMENT_FAILED, async (eventData: any) => {
  try {
    const { orderId } = eventData;
    if (!orderId) return;

    console.log(`⚠️ Order Service: Processing payment.failed for order ${orderId}`);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { order_items: true },
    });

    if (!order) return;

    await prisma.$transaction(async (tx) => {
      // Update order status to PAYMENT_FAILED
      await tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.PAYMENT_FAILED },
      });

      // Release reserved stock back to available stock
      await InventoryService.releaseStock(
        order.order_items.map((i) => ({ productId: i.product_id, quantity: i.quantity })),
        tx
      );
    });

    await publishEvent(TOPICS.INVENTORY_RELEASED, { orderId });
    console.log(`🔄 Order ${orderId} marked PAYMENT_FAILED and reserved inventory released.`);
  } catch (err: any) {
    console.error('❌ Error handling payment.failed in Order Service:', err.message);
  }
});
