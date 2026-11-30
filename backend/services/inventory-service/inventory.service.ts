import { prisma } from '../../shared/database/prisma';
import { ValidationError, NotFoundError } from '../../shared/errors';
import { Prisma } from '@prisma/client';

export interface StockItem {
  productId: string;
  quantity: number;
}

export class InventoryService {
  /**
   * Reserves stock for an order.
   * Moves stock from available_quantity to reserved_quantity.
   * Throws ValidationError if stock is insufficient.
   */
  public static async reserveStock(
    items: StockItem[],
    tx: Prisma.TransactionClient = prisma
  ): Promise<void> {
    for (const item of items) {
      if (item.quantity <= 0) {
        throw new ValidationError('Item quantity must be greater than zero');
      }

      const inv = await tx.inventory.findUnique({
        where: { product_id: item.productId },
        include: { product: true },
      });

      if (!inv) {
        throw new NotFoundError(`Inventory not found for product ID: ${item.productId}`);
      }

      if (inv.available_quantity < item.quantity) {
        throw new ValidationError(
          `Insufficient stock for "${inv.product.name}". Available: ${inv.available_quantity}, Requested: ${item.quantity}`
        );
      }

      await tx.inventory.update({
        where: { id: inv.id },
        data: {
          available_quantity: { decrement: item.quantity },
          reserved_quantity: { increment: item.quantity },
        },
      });
    }
  }

  /**
   * Releases previously reserved stock back to available stock.
   * Used when payment fails or order is cancelled.
   */
  public static async releaseStock(
    items: StockItem[],
    tx: Prisma.TransactionClient = prisma
  ): Promise<void> {
    for (const item of items) {
      const inv = await tx.inventory.findUnique({
        where: { product_id: item.productId },
      });

      if (!inv) continue;

      const qtyToRelease = Math.min(inv.reserved_quantity, item.quantity);

      await tx.inventory.update({
        where: { id: inv.id },
        data: {
          reserved_quantity: { decrement: qtyToRelease },
          available_quantity: { increment: qtyToRelease },
        },
      });
    }
  }

  /**
   * Confirms stock sale upon successful payment.
   * Moves stock from reserved_quantity to sold_quantity.
   */
  public static async confirmStock(
    items: StockItem[],
    tx: Prisma.TransactionClient = prisma
  ): Promise<void> {
    for (const item of items) {
      const inv = await tx.inventory.findUnique({
        where: { product_id: item.productId },
      });

      if (!inv) continue;

      const qtyToConfirm = Math.min(inv.reserved_quantity, item.quantity);

      await tx.inventory.update({
        where: { id: inv.id },
        data: {
          reserved_quantity: { decrement: qtyToConfirm },
          sold_quantity: { increment: qtyToConfirm },
        },
      });
    }
  }

  /**
   * Get current stock status for a single product.
   */
  public static async getProductStock(productId: string) {
    const inv = await prisma.inventory.findUnique({
      where: { product_id: productId },
      include: { product: true },
    });

    if (!inv) {
      throw new NotFoundError(`Inventory for product ${productId} not found`);
    }

    return {
      productId: inv.product_id,
      productName: inv.product.name,
      availableQuantity: inv.available_quantity,
      reservedQuantity: inv.reserved_quantity,
      soldQuantity: inv.sold_quantity,
      isAvailable: inv.available_quantity > 0,
    };
  }

  /**
   * Batch check availability for cart items.
   */
  public static async checkAvailability(items: StockItem[]) {
    const results = [];
    let allAvailable = true;

    for (const item of items) {
      const inv = await prisma.inventory.findUnique({
        where: { product_id: item.productId },
        include: { product: true },
      });

      const isAvailable = !!inv && inv.available_quantity >= item.quantity;
      if (!isAvailable) {
        allAvailable = false;
      }

      results.push({
        productId: item.productId,
        productName: inv?.product.name || 'Unknown Item',
        requestedQuantity: item.quantity,
        availableQuantity: inv?.available_quantity || 0,
        isAvailable,
      });
    }

    return {
      allAvailable,
      items: results,
    };
  }
}
