import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';

// Load environment variables
dotenv.config();

import authRoutes from '../services/auth-service/auth.routes';
import productRoutes from '../services/product-service/product.routes';
import inventoryRoutes from '../services/inventory-service/inventory.routes';
import orderRoutes from '../services/order-service/order.routes';
import paymentRoutes from '../services/payment-service/payment.routes';
import ledgerRoutes from '../services/ledger-service/ledger.routes';
import notificationRoutes from '../services/notification-service/notification.routes';

import { errorHandler } from '../shared/middleware/error.middleware';
import { initKafka } from '../shared/kafka/kafka';
import { prisma } from '../shared/database/prisma';
import { redis } from '../shared/redis/redis';
import { sendSuccess } from '../shared/utils/response';

const app = express();
const PORT = process.env.PORT || 3000;

// 1. CORS Configuration
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Request-ID'],
    exposedHeaders: ['X-Request-ID', 'X-Cache-Lookup'],
  })
);

// 2. Body Parser
app.use(express.json());

// 3. Request ID & Logging Middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  const requestId = (req.headers['x-request-id'] as string) || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);

  res.on('finish', () => {
    const duration = Date.now() - start;
    const logLevel = res.statusCode >= 500 ? '❌' : res.statusCode >= 400 ? '⚠️' : '✅';
    console.log(
      `${logLevel} [${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms [ReqID: ${requestId.slice(0, 8)}]`
    );
  });

  next();
});

// 4. Gateway Healthcheck
app.get('/api/health', async (_req: Request, res: Response) => {
  let dbStatus = 'UP';
  let redisStatus = 'UP';

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    dbStatus = 'DOWN';
  }

  try {
    const ping = await redis.ping();
    if (ping !== 'PONG') redisStatus = 'DEGRADED';
  } catch {
    redisStatus = 'DOWN';
  }

  return sendSuccess(res, {
    service: 'PayFlow API Gateway',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    status: dbStatus === 'UP' && redisStatus === 'UP' ? 'HEALTHY' : 'DEGRADED',
    checks: {
      database: dbStatus,
      redis: redisStatus,
      paymentMode: process.env.PAYMENT_MODE || 'SUCCESS',
    },
  });
});

// 5. Mount Service Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/ledger', ledgerRoutes);
app.use('/api/notifications', notificationRoutes);

// 6. Centralized Error Handler
app.use(errorHandler);

// 7. Start Server & Background Services
let serverInstance: any = null;

export async function startServer() {
  if (serverInstance && serverInstance.listening) {
    return serverInstance;
  }

  // Initialize Kafka asynchronously
  initKafka().catch((err) => {
    console.warn('⚠️ Kafka init warning:', err.message);
  });

  serverInstance = app.listen(PORT, () => {
    console.log(`🚀 PayFlow API Gateway running on http://localhost:${PORT}`);
    console.log(`🛡️  Mode: ${process.env.NODE_ENV || 'development'} | Payment Mode: ${process.env.PAYMENT_MODE || 'SUCCESS'}`);
  });

  return serverInstance;
}

startServer();

export default app;
