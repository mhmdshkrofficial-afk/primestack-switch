import { prisma } from "./src/core/database.js";

async function main() {
  const user = await prisma.user.findFirst({
    where: { email: "admin@primestack.io" },
    select: { email: true, portalPinHash: true, passwordHash: true, role: true },
  });

  console.log("User:", JSON.stringify(user, null, 2));
}

main();
