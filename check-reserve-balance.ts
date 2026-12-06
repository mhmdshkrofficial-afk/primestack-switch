import { prisma } from "./src/core/database.js";

async function query() {
  await prisma.$connect();
  const account = await prisma.account.findUnique({
    where: { code: 'WALLET-TEST-RESERVE-001-USD' }
  });
  console.log('WALLET-TEST-RESERVE-001-USD:', account?.balance);
  
  // Check SYSTEM-FUNDING balance
  const systemFunding = await prisma.account.findUnique({
    where: { code: 'SYSTEM-FUNDING-USD' }
  });
  console.log('SYSTEM-FUNDING-USD:', systemFunding?.balance);
  
  process.exit(0);
}

query();
