import { prisma } from "./src/core/database.js";

async function main() {
  const accounts = await prisma.account.findMany({
    where: {
      OR: [
        { code: { contains: "BANK" } },
        { code: { contains: "PLATFORM" } }
      ]
    }
  });
  
  console.log("Bank/Platform Accounts:");
  accounts.forEach(a => {
    console.log(`${a.code} | Type: ${a.type} | Balance: ${a.balance.toString()}`);
  });
  
  process.exit(0);
}

main();
