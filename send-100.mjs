import { PrismaClient } from '@prisma/client';
import { executeWisePayout } from './src/modules/wallet/wise-outbound.js';
import { prisma } from './src/core/database.js';

async function main() {
  const recipient = {
    accountHolderName: 'PRIMESTACK TECHNOLOGIES LLC',
    routingNumber: '084009519',
    accountNumber: '343612919064346',
    country: 'US',
    address: {
      firstLine: '1 Letterman Drive',
      city: 'San Francisco',
      state: 'CA',
      postCode: '94129',
      country: 'US'
    }
  };

  try {
    const result = await executeWisePayout({
      amount: '100',
      currency: 'USD',
      reference: 'FUND-LOAD-2026-001',
      description: 'Fund load to Wise virtual account',
      recipient: recipient,
      postedBy: 'system'
    });
    
    console.log('SUCCESS');
    console.log('Wise Transfer ID:', result.wiseTransferId);
    console.log('Reference:', result.reference);
    console.log('Amount:', result.amount, result.currency);
    console.log('Journal Entry:', result.journalEntryRef);
    
  } catch (error) {
    console.error('ERROR:', error.message);
  }
}

main().finally(() => prisma.$disconnect());
