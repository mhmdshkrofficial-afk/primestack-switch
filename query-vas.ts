import { prisma } from "./src/core/database.js";
import { Decimal } from "./src/core/decimal.js";

async function query() {
  await prisma.$connect();
  const vas = await prisma.virtualAccount.findMany({
    where: { currency: 'USD', active: true },
    include: { wallet: { include: { account: true } } }
  });
  console.log('Virtual Accounts:');
  for (const va of vas) {
    console.log('External ID:', va.externalId);
    console.log('Wallet:', va.wallet.walletAddress);
    console.log('Account:', va.wallet.account.code);
    console.log('Account Balance:', va.wallet.account.balance);
    console.log('');
  }
  process.exit(0);
}

query();
