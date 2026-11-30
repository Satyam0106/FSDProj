import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { prisma } from '../../shared/database/prisma';
import { redis, generatePayloadHash, IdempotencyRecord } from '../../shared/redis/redis';
import { sendSuccess, sendError } from '../../shared/utils/response';
import {
  NotFoundError,
  ValidationError,
  UnauthorizedError,
  ConflictError,
  IdempotencyConflictError,
} from '../../shared/errors';
import { orchestrator } from './payment.orchestrator';
import { publishEvent, TOPICS } from '../../shared/kafka/kafka';
import { PaymentStatus, OrderStatus, Role } from '@prisma/client';

export const createPaymentSchema = z.object({
  orderId: z.string().uuid('Valid order UUID is required'),
  paymentMethod: z.string().min(1, 'Payment method is required'),
  simulatorOutcome: z.enum(['SUCCESS', 'FAILED', 'TIMEOUT']).optional(),
  provider: z.string().optional().default('MOCK'),
});

export const refundPaymentSchema = z.object({
  amount: z.number().int().positive().optional(),
  reason: z.string().optional().default('Customer requested refund'),
});

export async function processPayment(req: Request, res: Response, next: NextFunction) {
  const idempotencyKey = req.headers['idempotency-key'] as string;

  if (!idempotencyKey) {
    return next(new ValidationError('Header "Idempotency-Key" is required for payment execution'));
  }

  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const validated = createPaymentSchema.parse(req.body);
    const payloadHash = generatePayloadHash(validated);
    const redisKey = `idempotency:${idempotencyKey}`;

    // -----------------------------------------------------------------------
    // Step 1: Redis Idempotency Check
    // -----------------------------------------------------------------------
    let cachedRecordRaw: string | null = null;
    try {
      cachedRecordRaw = await redis.get(redisKey);
    } catch (err: any) {
      console.warn('⚠️ Redis lookup error:', err.message);
    }

    if (cachedRecordRaw) {
      const cachedRecord: IdempotencyRecord = JSON.parse(cachedRecordRaw);

      // Check for payload conflict
      if (cachedRecord.payloadHash !== payloadHash) {
        throw new IdempotencyConflictError(
          'Idempotency key has already been used with a different request payload'
        );
      }

      // If pending, concurrent duplicate request
      if (cachedRecord.status === 'PENDING') {
        throw new ConflictError('A payment request with this idempotency key is currently processing');
      }

      // Completed: return identical cached response without re-executing
      console.log(`⚡ Idempotency Hit for key ${idempotencyKey} - returning cached response`);
      res.setHeader('X-Cache-Lookup', 'HIT-IDEMPOTENT');
      return res.status(cachedRecord.statusCode || 200).json({
        ...(cachedRecord.response as object),
        data: {
          ...((cachedRecord.response as any)?.data || {}),
          idempotentReplay: true,
        },
      });
    }

    // Set lock in Redis (status PENDING, 300s TTL)
    try {
      const pendingRecord: IdempotencyRecord = {
        status: 'PENDING',
        payloadHash,
        createdAt: new Date().toISOString(),
      };
      await redis.set(redisKey, JSON.stringify(pendingRecord), 'EX', 300);
    } catch (err: any) {
      console.warn('⚠️ Redis write pending error:', err.message);
    }

    // -----------------------------------------------------------------------
    // Step 2: Validate Order Status
    // -----------------------------------------------------------------------
    const order = await prisma.order.findUnique({
      where: { id: validated.orderId },
      include: {
        order_items: true,
        payments: true,
      },
    });

    if (!order) {
      throw new NotFoundError(`Order with ID ${validated.orderId} does not exist`);
    }

    if (req.user.role !== Role.ADMIN && order.user_id !== req.user.userId) {
      throw new UnauthorizedError('You are not authorized to pay for this order');
    }

    if (order.status === OrderStatus.CONFIRMED) {
      throw new ConflictError('This order has already been paid and confirmed');
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new ConflictError('Cannot process payment for a cancelled order');
    }

    // -----------------------------------------------------------------------
    // Step 3: Initialize Payment & Attempt Record
    // -----------------------------------------------------------------------
    const payment = await prisma.payment.create({
      data: {
        order_id: order.id,
        user_id: req.user.userId,
        amount: order.total_amount,
        currency: order.currency,
        status: PaymentStatus.PROCESSING,
        provider: validated.provider || 'MOCK',
        idempotency_key: idempotencyKey,
      },
    });

    const attemptCount = await prisma.paymentAttempt.count({
      where: { payment_id: payment.id },
    });

    const attempt = await prisma.paymentAttempt.create({
      data: {
        payment_id: payment.id,
        provider: validated.provider || 'MOCK',
        attempt_number: attemptCount + 1,
        status: 'INITIATED',
      },
    });

    await publishEvent(TOPICS.PAYMENT_CREATED, {
      paymentId: payment.id,
      orderId: order.id,
      amount: payment.amount,
      currency: payment.currency,
    });

    // -----------------------------------------------------------------------
    // Step 4: Dispatch to Provider Orchestrator
    // -----------------------------------------------------------------------
    const { provider, response } = await orchestrator.executePayment(
      {
        paymentId: payment.id,
        orderId: order.id,
        amount: payment.amount,
        currency: payment.currency,
        customerId: req.user.userId,
        paymentMethod: validated.paymentMethod,
        simulatorOutcome: validated.simulatorOutcome,
      },
      validated.provider
    );

    // -----------------------------------------------------------------------
    // Step 5: Handle Outcome (SUCCESS vs FAILED/TIMEOUT)
    // -----------------------------------------------------------------------
    if (response.status === 'SUCCESS') {
      const transactionHash = `0x${crypto.randomBytes(8).toString('hex')}`;

      // Update payment to CAPTURED
      const updatedPayment = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.CAPTURED,
          transaction_hash: transactionHash,
        },
      });

      // Update attempt to SUCCESS
      await prisma.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          status: 'SUCCESS',
          provider_reference: response.providerPaymentId,
        },
      });

      // Publish Kafka event
      await publishEvent(TOPICS.PAYMENT_SUCCESS, {
        paymentId: updatedPayment.id,
        orderId: order.id,
        userId: req.user.userId,
        amount: updatedPayment.amount,
        currency: updatedPayment.currency,
        provider: provider.name,
        providerPaymentId: response.providerPaymentId,
        transactionHash,
      });

      const successData = {
        paymentId: updatedPayment.id,
        orderId: order.id,
        amount: updatedPayment.amount,
        currency: updatedPayment.currency,
        status: updatedPayment.status,
        paymentMethod: validated.paymentMethod,
        provider: provider.name,
        providerPaymentId: response.providerPaymentId,
        transactionHash,
        idempotentReplay: false,
        createdAt: updatedPayment.created_at,
      };

      const finalResponse = {
        success: true,
        data: successData,
        message: 'Payment processed successfully',
      };

      // Cache completed response in Redis (24-hour TTL)
      try {
        const completedRecord: IdempotencyRecord = {
          status: 'COMPLETED',
          payloadHash,
          statusCode: 200,
          response: finalResponse,
          createdAt: new Date().toISOString(),
        };
        await redis.set(redisKey, JSON.stringify(completedRecord), 'EX', 86400);
      } catch (err: any) {
        console.warn('⚠️ Redis write completed error:', err.message);
      }

      return res.status(200).json(finalResponse);
    } else {
      // Payment Failed or Timed Out
      const errorCode = response.errorCode || 'PAYMENT_FAILED';
      const errorMessage =
        response.errorMessage || 'Payment provider declined the transaction';

      // Update payment to FAILED
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.FAILED },
      });

      // Update attempt to FAILED
      await prisma.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          status: 'FAILED',
          error_code: errorCode,
          provider_reference: response.providerPaymentId,
        },
      });

      // Publish Kafka event
      await publishEvent(TOPICS.PAYMENT_FAILED, {
        paymentId: payment.id,
        orderId: order.id,
        userId: req.user.userId,
        amount: payment.amount,
        currency: payment.currency,
        errorCode,
        errorMessage,
      });

      const failureResponse = {
        success: false,
        error: {
          code: errorCode,
          message: errorMessage,
          details: {
            paymentId: payment.id,
            orderId: order.id,
            attemptNumber: attempt.attempt_number,
            providerPaymentId: response.providerPaymentId,
          },
        },
      };

      // Cache failure in Redis (24-hour TTL)
      try {
        const failedRecord: IdempotencyRecord = {
          status: 'COMPLETED',
          payloadHash,
          statusCode: 402,
          response: failureResponse,
          createdAt: new Date().toISOString(),
        };
        await redis.set(redisKey, JSON.stringify(failedRecord), 'EX', 86400);
      } catch (err: any) {
        console.warn('⚠️ Redis write failed error:', err.message);
      }

      return res.status(402).json(failureResponse);
    }
  } catch (err) {
    next(err);
  }
}

export async function getPaymentById(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const { id } = req.params;

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        order: {
          select: {
            id: true,
            status: true,
            total_amount: true,
          },
        },
        payment_attempts: {
          orderBy: { attempt_number: 'asc' },
        },
        ledger_entries: true,
      },
    });

    if (!payment) {
      throw new NotFoundError(`Payment with ID ${id} not found`);
    }

    if (req.user.role !== Role.ADMIN && payment.user_id !== req.user.userId) {
      throw new UnauthorizedError('You are not authorized to view this payment');
    }

    return sendSuccess(res, { payment });
  } catch (err) {
    next(err);
  }
}

export async function refundPayment(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const { id } = req.params;
    const validated = refundPaymentSchema.parse(req.body);

    const payment = await prisma.payment.findUnique({
      where: { id },
    });

    if (!payment) {
      throw new NotFoundError(`Payment with ID ${id} not found`);
    }

    if (payment.status !== PaymentStatus.CAPTURED) {
      throw new ConflictError('Only CAPTURED payments can be refunded');
    }

    const refundAmount = validated.amount || payment.amount;

    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.REFUNDED },
    });

    // Create REFUND ledger entry
    const ledger = await prisma.ledgerEntry.create({
      data: {
        payment_id: payment.id,
        entry_type: 'REFUND',
        amount: refundAmount,
        currency: payment.currency,
        reference: `REFUND_${Date.now()}`,
      },
    });

    return sendSuccess(
      res,
      {
        payment: updatedPayment,
        ledger,
      },
      'Payment refunded successfully'
    );
  } catch (err) {
    next(err);
  }
}
