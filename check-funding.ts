import { prisma } from "./src/core/database.js";

async function main() {
  const accounts = await prisma.account.findMany({
    where: {
      OR: [
        { code: { startsWith: "SYSTEM-FUNDING" } },
        { code: { startsWith: "WISE:" } },
        { code: { startsWith: "RAILS:" } },
      ],
    },
  });

  console.log("Funding/Rails Accounts:");
  accounts.forEach(a => {
    console.log(`${a.code} | Type: ${a.type} | Balance: ${a.balance.toString()}`);
  });
}

main();
