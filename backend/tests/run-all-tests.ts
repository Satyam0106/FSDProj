import { prisma } from '../shared/database/prisma';
import { redis } from '../shared/redis/redis';
import app, { startServer } from '../api-gateway/index';
import crypto from 'crypto';
import http from 'http';

let server: http.Server;
const BASE_URL = 'http://localhost:3000/api';

async function request(
  endpoint: string,
  method = 'GET',
  body?: any,
  headers: Record<string, string> = {}
) {
  const url = `${BASE_URL}${endpoint}`;
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, data };
}

let authToken = '';
let testProductId = '';
let testProductPrice = 0;

async function runTests() {
  console.log('🧪 Starting PayFlow Backend Comprehensive Test Suite...\n');

  server = await startServer();
  // Small wait for server bind
  await new Promise((r) => setTimeout(r, 500));

  let passedCount = 0;
  let failedCount = 0;

  function assert(condition: boolean, testName: string, errorDetails?: any) {
    if (condition) {
      console.log(`  ✅ PASSED: ${testName}`);
      passedCount++;
    } else {
      console.error(`  ❌ FAILED: ${testName}`);
      if (errorDetails) {
        console.error('     Details:', errorDetails);
      }
      failedCount++;
    }
  }

  try {
    // -----------------------------------------------------------------------
    // Test 1: API Gateway Healthcheck
    // -----------------------------------------------------------------------
    console.log('--- 1. API Gateway & Healthcheck ---');
    const health = await request('/health');
    assert(health.status === 200, 'GET /api/health returns 200');
    assert(health.data.data.checks.database === 'UP', 'Database is UP');
    assert(health.data.data.checks.redis === 'UP', 'Redis is UP');

    // -----------------------------------------------------------------------
    // Test 2: Authentication (Login with Demo Customer)
    // -----------------------------------------------------------------------
    console.log('\n--- 2. Authentication Flow ---');
    const loginRes = await request('/auth/login', 'POST', {
      email: 'rahul.sharma@payflowtest.dev',
      password: 'Password123!',
    });
    assert(loginRes.status === 200, 'POST /api/auth/login succeeds');
    assert(!!loginRes.data.data.token, 'JWT Token issued');
    authToken = loginRes.data.data.token;

    const meRes = await request('/auth/me', 'GET', undefined, {
      Authorization: `Bearer ${authToken}`,
    });
    assert(meRes.status === 200, 'GET /api/auth/me returns authenticated user profile');
    assert(meRes.data.data.user.email === 'rahul.sharma@payflowtest.dev', 'User email verified');

    // -----------------------------------------------------------------------
    // Test 3: Products Catalog
    // -----------------------------------------------------------------------
    console.log('\n--- 3. Product Catalog & Inventory View ---');
    const productsRes = await request('/products');
    assert(productsRes.status === 200, 'GET /api/products returns 200');
    assert(productsRes.data.data.products.length >= 8, 'Returns at least 8 seeded products');

    const firstProduct = productsRes.data.data.products[0];
    testProductId = firstProduct.id;
    testProductPrice = firstProduct.price;
    assert(Number.isInteger(testProductPrice), 'Product price is an integer (paise)');
    assert(firstProduct.inventory.availableQuantity > 0, 'Inventory available quantity > 0');

    // -----------------------------------------------------------------------
    // Test 4: Create Order & Inventory Reservation
    // -----------------------------------------------------------------------
    console.log('\n--- 4. Order Creation & Inventory Reservation ---');
    const initialInv = await prisma.inventory.findUnique({
      where: { product_id: testProductId },
    });
    const initialAvailable = initialInv!.available_quantity;
    const initialReserved = initialInv!.reserved_quantity;

    const orderRes = await request(
      '/orders',
      'POST',
      {
        items: [{ productId: testProductId, quantity: 2 }],
        shippingAddress: {
          name: 'Rahul Sharma',
          street: 'Flat 402, Indiranagar 100ft Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          phone: '+91 98765 43210',
        },
      },
      { Authorization: `Bearer ${authToken}` }
    );

    assert(orderRes.status === 201, 'POST /api/orders creates order in PENDING status');
    const createdOrderId = orderRes.data.data.order.id;
    assert(
      orderRes.data.data.order.totalAmount === testProductPrice * 2,
      'Order total calculated correctly in integer paise'
    );

    const postOrderInv = await prisma.inventory.findUnique({
      where: { product_id: testProductId },
    });
    assert(
      postOrderInv!.available_quantity === initialAvailable - 2,
      'Inventory available_quantity decremented by 2'
    );
    assert(
      postOrderInv!.reserved_quantity === initialReserved + 2,
      'Inventory reserved_quantity incremented by 2'
    );

    // -----------------------------------------------------------------------
    // Test 5: Payment Idempotency Check & Duplicate Request Handling
    // -----------------------------------------------------------------------
    console.log('\n--- 5. Payment Idempotency & Provider Orchestration ---');
    const idempotencyKey = `idemp_test_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    // Request 1: First payment execution
    const payRes1 = await request(
      '/payments',
      'POST',
      {
        orderId: createdOrderId,
        paymentMethod: 'payflow_wallet',
        simulatorOutcome: 'SUCCESS',
      },
      {
        Authorization: `Bearer ${authToken}`,
        'Idempotency-Key': idempotencyKey,
      }
    );

    assert(payRes1.status === 200, 'First payment request succeeds (200 OK)');
    assert(payRes1.data.data.status === 'CAPTURED', 'Payment status is CAPTURED');
    assert(payRes1.data.data.idempotentReplay === false, 'First payment was not a replay');
    const paymentId = payRes1.data.data.paymentId;

    // Count payments in DB for this order
    const paymentCount = await prisma.payment.count({
      where: { order_id: createdOrderId },
    });
    assert(paymentCount === 1, 'Exactly ONE payment record exists in database');

    // Request 2: Duplicate payment with SAME Idempotency-Key
    const payRes2 = await request(
      '/payments',
      'POST',
      {
        orderId: createdOrderId,
        paymentMethod: 'payflow_wallet',
        simulatorOutcome: 'SUCCESS',
      },
      {
        Authorization: `Bearer ${authToken}`,
        'Idempotency-Key': idempotencyKey,
      }
    );

    assert(payRes2.status === 200, 'Duplicate payment returns 200 OK');
    assert(payRes2.data.data.idempotentReplay === true, 'Duplicate response flagged as idempotent replay');
    assert(payRes2.data.data.paymentId === paymentId, 'Returned identical paymentId');

    const paymentCountAfterDuplicate = await prisma.payment.count({
      where: { order_id: createdOrderId },
    });
    assert(
      paymentCountAfterDuplicate === 1,
      'CRITICAL: Exactly ONE payment was created despite duplicate calls'
    );

    // Request 3: Same Idempotency-Key with DIFFERENT payload -> 422 Conflict
    const payResConflict = await request(
      '/payments',
      'POST',
      {
        orderId: createdOrderId,
        paymentMethod: 'different_method', // Mismatched payload
      },
      {
        Authorization: `Bearer ${authToken}`,
        'Idempotency-Key': idempotencyKey,
      }
    );
    assert(
      payResConflict.status === 422,
      'Same Idempotency-Key with modified payload returns 422 IDEMPOTENCY_CONFLICT'
    );

    // -----------------------------------------------------------------------
    // Test 6: Asynchronous Coordination (Order CONFIRMED & Inventory SOLD)
    // -----------------------------------------------------------------------
    console.log('\n--- 6. Event-Driven Coordination & Ledger ---');
    // Allow small time for Kafka / local event bus consumer
    await new Promise((r) => setTimeout(r, 200));

    const updatedOrder = await prisma.order.findUnique({
      where: { id: createdOrderId },
    });
    assert(updatedOrder?.status === 'CONFIRMED', 'Order status progressed to CONFIRMED');

    const finalInv = await prisma.inventory.findUnique({
      where: { product_id: testProductId },
    });
    assert(
      finalInv?.sold_quantity === initialInv!.sold_quantity + 2,
      'Inventory reserved converted to sold_quantity'
    );
    assert(
      finalInv?.reserved_quantity === initialReserved,
      'Inventory reserved_quantity restored to baseline'
    );

    // Ledger Entry Check
    const ledgerEntry = await prisma.ledgerEntry.findFirst({
      where: { payment_id: paymentId },
    });
    assert(!!ledgerEntry, 'Ledger entry created for captured payment');
    assert(ledgerEntry?.entry_type === 'PAYMENT_CAPTURED', 'Ledger entry_type is PAYMENT_CAPTURED');
    assert(ledgerEntry?.amount === testProductPrice * 2, 'Ledger amount matches payment amount');

    // Notification Check
    const notifications = await prisma.notification.findMany({
      where: { order_id: createdOrderId },
    });
    assert(notifications.length > 0, 'Notification generated for confirmed order and payment success');

    // -----------------------------------------------------------------------
    // Test 7: Payment Failure Handling & Inventory Release
    // -----------------------------------------------------------------------
    console.log('\n--- 7. Payment Failure & Inventory Release Flow ---');
    // Create new order to test failure
    const orderFailRes = await request(
      '/orders',
      'POST',
      {
        items: [{ productId: testProductId, quantity: 1 }],
        shippingAddress: {
          name: 'Rahul Sharma',
          street: 'Flat 402, Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560038',
          phone: '+91 98765 43210',
        },
      },
      { Authorization: `Bearer ${authToken}` }
    );
    const failOrderId = orderFailRes.data.data.order.id;

    const preFailInv = await prisma.inventory.findUnique({
      where: { product_id: testProductId },
    });

    const failKey = `idemp_fail_${Date.now()}`;
    const payFailRes = await request(
      '/payments',
      'POST',
      {
        orderId: failOrderId,
        paymentMethod: 'upi',
        simulatorOutcome: 'FAILED',
      },
      {
        Authorization: `Bearer ${authToken}`,
        'Idempotency-Key': failKey,
      }
    );

    assert(payFailRes.status === 402, 'Failed payment returns 402 Payment Required');
    assert(payFailRes.data.error.code === 'INSUFFICIENT_FUNDS_OR_DECLINED', 'Error code returned');

    // Wait for event consumer
    await new Promise((r) => setTimeout(r, 200));

    const failedOrder = await prisma.order.findUnique({
      where: { id: failOrderId },
    });
    assert(failedOrder?.status === 'PAYMENT_FAILED', 'Order status changed to PAYMENT_FAILED');

    const postFailInv = await prisma.inventory.findUnique({
      where: { product_id: testProductId },
    });
    assert(
      postFailInv!.available_quantity === preFailInv!.available_quantity + 1,
      'Reserved stock RELEASED back to available_quantity upon payment failure'
    );

    // -----------------------------------------------------------------------
    // Summary
    // -----------------------------------------------------------------------
    console.log(`\n========================================`);
    console.log(`🎉 TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log(`========================================\n`);

    if (failedCount > 0) {
      process.exit(1);
    }
  } catch (err: any) {
    console.error('💥 Unexpected test error:', err);
    process.exit(1);
  } finally {
    if (server) {
      server.close();
    }
    await prisma.$disconnect();
    redis.disconnect();
    process.exit(0);
  }
}

runTests();
