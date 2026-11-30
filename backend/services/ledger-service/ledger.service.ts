import { prisma } from '../../shared/database/prisma';
import { onEvent, TOPICS } from '../../shared/kafka/kafka';
import { LedgerEntryType } from '@prisma/client';

export class LedgerService {
  /**
   * Records a ledger entry for a captured payment or refund.
   */
  public static async recordEntry(data: {
    paymentId: string;
    entryType: LedgerEntryType;
    amount: number;
    currency: string;
    reference: string;
  }) {
    console.log(`📒 Ledger Service: Recording ${data.entryType} for payment ${data.paymentId}`);
    return prisma.ledgerEntry.create({
      data: {
        payment_id: data.paymentId,
        entry_type: data.entryType,
        amount: data.amount,
        currency: data.currency,
        reference: data.reference,
      },
    });
  }

  public static async getEntriesByPaymentId(paymentId: string) {
    return prisma.ledgerEntry.findMany({
      where: { payment_id: paymentId },
      orderBy: { created_at: 'asc' },
    });
  }

  public static async getAllEntries() {
    return prisma.ledgerEntry.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        payment: {
          select: {
            order_id: true,
            user_id: true,
            status: true,
          },
        },
      },
    });
  }
}

// Subscribe to Kafka payment.success
onEvent(TOPICS.PAYMENT_SUCCESS, async (eventData: any) => {
  try {
    const { paymentId, amount, currency, transactionHash } = eventData;
    if (!paymentId) return;

    await LedgerService.recordEntry({
      paymentId,
      entryType: LedgerEntryType.PAYMENT_CAPTURED,
      amount,
      currency: currency || 'INR',
      reference: `CAPTURE_${transactionHash || Date.now()}`,
    });

    console.log(`✅ Ledger Entry created for payment ${paymentId}`);
  } catch (err: any) {
    console.error('❌ Error recording ledger entry on payment.success:', err.message);
  }
});
