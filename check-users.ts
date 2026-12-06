import { prisma } from "./src/core/database.js";

async function main() {
  const users = await prisma.user.findMany({
    select: { email: true, role: true, isActive: true, portalPinHash: true },
  });

  console.log("Users:", JSON.stringify(users, null, 2));
}

main();
