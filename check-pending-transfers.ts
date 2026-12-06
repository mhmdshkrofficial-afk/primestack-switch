import { prisma } from "./src/core/database.js";

async function main() {
  await prisma.$connect();
  const transfers = await prisma.transfer.findMany({
    where: { status: { in: ["PENDING", "PROCESSING"] } },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  console.log("Pending Transfers:");
  for (const t of transfers) {
    console.log("Ref:", t.reference);
    console.log("Type:", t.type);
    console.log("Status:", t.status);
    console.log("Amount:", t.amount, t.currency);
    console.log("Source:", t.sourceType, t.sourceId);
    console.log("Dest:", t.destType, t.destId);
    console.log("Metadata:", JSON.stringify(t.metadata, null, 2));
    console.log("");
  }

  process.exit(0);
}

main();
