import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const vas = await prisma.virtualAccount.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      walletId: true,
      provider: true,
      externalId: true,
      currency: true,
      accountNumber: true,
      details: true,
      active: true
    }
  });
  console.log('=== VIRTUAL ACCOUNTS ===');
  for (const v of vas) {
    console.log(v.id + ' | wallet: ' + v.walletId + ' | provider: ' + v.provider + ' | currency: ' + v.currency + ' | Acc: ' + v.accountNumber + ' | Active: ' + v.active);
    if (v.details) {
      console.log('  details: ' + JSON.stringify(v.details));
    }
  }
}

main().finally(() => prisma.$disconnect());
