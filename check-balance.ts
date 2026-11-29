import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const accounts = await prisma.account.findMany({
    where: {
      OR: [
        { balance: { gt: 0 } },
        { heldBalance: { gt: 0 } }
      ]
    },
    select: {
      code: true,
      name: true,
      type: true,
      currency: true,
      balance: true,
      heldBalance: true
    },
    orderBy: { balance: 'desc' }
  });
  
  console.log('=== ACCOUNT BALANCES ===');
  for (const a of accounts) {
    console.log(a.code + ' | ' + a.currency + ' | Balance: ' + a.balance + ' | Held: ' + (a.heldBalance||0));
  }
  
  console.log('\n=== PLATFORM RESERVE BALANCES ===');
  const reserves = await prisma.account.findMany({
    where: { code: { startsWith: 'PLATFORM:RESERVE:' } },
    select: { code: true, balance: true, currency: true }
  });
  for (const r of reserves) {
    console.log(r.code + ' | Balance: ' + r.balance);
  }
  
  console.log('\n=== LEDGER ENTRIES (last 50) ===');
  const entries = await prisma.journalEntry.findMany({
    take: 50,
    orderBy: { createdAt: 'desc' },
    select: {
      reference: true,
      source: true,
      status: true,
      description: true,
      createdAt: true,
      lines: {
        select: {
          account: { select: { code: true } },
          debit: true,
          credit: true
        }
      }
    }
  });
  
  for (const e of entries) {
    const lines = e.lines.map(l => `${l.account.code}: D=${l.debit} C=${l.credit}`).join(', ');
    console.log(e.reference + ' | ' + e.source + ' | ' + e.status + ' | ' + lines);
  }
}

main().finally(() => prisma.$disconnect());
