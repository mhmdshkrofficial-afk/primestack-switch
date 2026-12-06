import { prisma } from "./src/core/database.js";

async function query() {
  await prisma.$connect();
  const entries = await prisma.journalEntry.findMany({
    where: {
      'lines': {
        some: { account: { code: 'SYSTEM-FUNDING-USD' } }
      }
    },
    include: {
      lines: { include: { account: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: 10
  });
  
  console.log('SYSTEM-FUNDING-USD Journal Entries:');
  for (const e of entries) {
    console.log('Entry:', e.reference);
    console.log('Source:', e.source);
    console.log('Description:', e.description);
    for (const l of e.lines) {
      console.log('  ' + l.account.code + ': Debit=' + l.debit + ', Credit=' + l.credit);
    }
    console.log('');
  }
  
  process.exit(0);
}

query();
