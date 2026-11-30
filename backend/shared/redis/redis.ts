import 'dotenv/config';
import Redis from 'ioredis';
import crypto from 'crypto';

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

export const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    return Math.min(times * 50, 2000);
  },
  enableOfflineQueue: true,
});

redis.on('connect', () => {
  console.log('⚡ Connected to Redis successfully');
});

redis.on('error', (err) => {
  console.error('❌ Redis Connection Error:', err.message);
});

export function generatePayloadHash(payload: unknown): string {
  const normalized = JSON.stringify(payload, Object.keys(payload as object || {}).sort());
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export interface IdempotencyRecord {
  status: 'PENDING' | 'COMPLETED';
  payloadHash: string;
  statusCode?: number;
  response?: unknown;
  createdAt: string;
}
