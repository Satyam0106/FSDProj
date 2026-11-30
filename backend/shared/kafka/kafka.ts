import { Kafka, Producer, Consumer, EachMessagePayload } from 'kafkajs';

export const TOPICS = {
  PAYMENT_CREATED: 'payment.created',
  PAYMENT_SUCCESS: 'payment.success',
  PAYMENT_FAILED: 'payment.failed',
  ORDER_CREATED: 'order.created',
  ORDER_CONFIRMED: 'order.confirmed',
  ORDER_CANCELLED: 'order.cancelled',
  INVENTORY_RESERVED: 'inventory.reserved',
  INVENTORY_RELEASED: 'inventory.released',
} as const;

export type TopicName = (typeof TOPICS)[keyof typeof TOPICS];

const kafkaBrokers = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');
const clientId = process.env.KAFKA_CLIENT_ID || 'payflow-orchestrator';

export const kafka = new Kafka({
  clientId,
  brokers: kafkaBrokers,
  retry: {
    initialRetryTime: 300,
    retries: 5,
  },
});

let producer: Producer | null = null;
let consumer: Consumer | null = null;
let isConnected = false;

// In-memory event listeners as a high-reliability fallback and immediate local event dispatcher
type EventHandler = (data: any) => Promise<void> | void;
const localEventBus: Map<string, EventHandler[]> = new Map();

export function onEvent(topic: string, handler: EventHandler) {
  const handlers = localEventBus.get(topic) || [];
  handlers.push(handler);
  localEventBus.set(topic, handlers);
}

export async function initKafka(): Promise<void> {
  try {
    producer = kafka.producer();
    await producer.connect();
    isConnected = true;
    console.log('⚡ Connected to Kafka Producer successfully');

    consumer = kafka.consumer({ groupId: 'payflow-group' });
    await consumer.connect();
    console.log('⚡ Connected to Kafka Consumer successfully');

    // Subscribe to all topics
    for (const topic of Object.values(TOPICS)) {
      await consumer.subscribe({ topic, fromBeginning: false });
    }

    await consumer.run({
      eachMessage: async ({ topic, message }: EachMessagePayload) => {
        try {
          const value = message.value?.toString();
          if (!value) return;
          const parsed = JSON.parse(value);
          console.log(`📥 Kafka Event Received [${topic}]:`, parsed);

          // Dispatch to handlers
          const handlers = localEventBus.get(topic) || [];
          for (const handler of handlers) {
            await handler(parsed);
          }
        } catch (err: any) {
          console.error(`❌ Error processing Kafka message on topic ${topic}:`, err.message);
        }
      },
    });
  } catch (err: any) {
    console.warn('⚠️ Kafka connection failed or not ready. Falling back to internal event bus:', err.message);
    isConnected = false;
  }
}

export async function publishEvent(topic: TopicName, data: Record<string, unknown>): Promise<void> {
  const payload = {
    ...data,
    timestamp: new Date().toISOString(),
  };

  // 1. Dispatch locally to guarantee immediate asynchronous execution in test & local runs
  const handlers = localEventBus.get(topic) || [];
  for (const handler of handlers) {
    setTimeout(async () => {
      try {
        await handler(payload);
      } catch (err: any) {
        console.error(`❌ Local event handler error for ${topic}:`, err.message);
      }
    }, 10);
  }

  // 2. Publish to Kafka if connected
  if (producer && isConnected) {
    try {
      await producer.send({
        topic,
        messages: [{ value: JSON.stringify(payload) }],
      });
      console.log(`📤 Published event to Kafka [${topic}]`);
    } catch (err: any) {
      console.warn(`⚠️ Failed to publish to Kafka [${topic}], processed locally:`, err.message);
    }
  }
}
