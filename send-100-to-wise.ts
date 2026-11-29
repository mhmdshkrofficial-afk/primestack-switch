import { PrismaClient } from '@prisma/client';
import { executeWisePayout } from './src/modules/wallet/wise-outbound.js';
import { prisma } from './src/core/database.js';
import { config } from './src/config/index.js';

const user = { id: 'admin-user-001', role: 'SUPER_ADMIN', merchantId: null };

async function main() {
  console.log('=== SENDING $100 TO WISE VIRTUAL ACCOUNT ===');
  
  // The Wise account details from the virtual account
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
      postedBy: user.id
    });
    
    console.log('=== SUCCESS ===');
    console.log('Wise Transfer ID:', result.wiseTransferId);
    console.log('Reference:', result.reference);
    console.log('Amount:', result.amount, result.currency);
    console.log('Journal Entry:', result.journalEntryRef);
    console.log('Message:', result.message);
    
  } catch (error: any) {
    console.error('=== ERROR ===');
    console.error('Type:', error.constructor.name);
    console.error('Message:', error.message);
    if (error.details) {
      console.error('Details:', JSON.stringify(error.details, null, 2));
    }
  }
}

main().finally(() => prisma.$disconnect());
