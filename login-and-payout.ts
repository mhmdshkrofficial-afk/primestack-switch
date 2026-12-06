import { prisma } from "./src/core/database.js";
import bcrypt from "bcryptjs";

async function main() {
  console.log("=== PAYOUT SCRIPT ===\n");
  
  // Check user credentials
  const user = await prisma.user.findFirst({
    where: { email: "admin@primestack.com" },
    select: {
      email: true,
      passwordHash: true,
      portalPinHash: true,
      role: true,
      isActive: true,
    },
  });

  console.log("User found:", user?.email);
  console.log("User is active:", user?.isActive);
  console.log("User has PIN hash:", !!user?.portalPinHash);
  console.log("User role:", user?.role);

  // Test password verification
  const testPassword = "Admin191@prime";
  if (user?.passwordHash) {
    const valid = await bcrypt.compare(testPassword, user.passwordHash);
    console.log(`Password '${testPassword}' valid:`, valid);
  }

  // Test PIN verification
  if (user?.portalPinHash) {
    const testPin = "123456789012";
    const pinValid = await bcrypt.compare(testPin, user.portalPinHash);
    console.log(`PIN '${testPin}' valid:`, pinValid);
  }

  // Check accounts for payout
  const fundingAccount = await prisma.account.findUnique({
    where: { code: "SYSTEM-FUNDING-USD" },
    select: { code: true, balance: true, type: true },
  });

  const reserveAccount = await prisma.account.findUnique({
    where: { code: "PLATFORM:RESERVE:USD" },
    select: { code: true, balance: true, type: true },
  });

  console.log("\n=== ACCOUNTS ===");
  console.log("SYSTEM-FUNDING-USD:", fundingAccount);
  console.log("PLATFORM:RESERVE:USD:", reserveAccount);

  process.exit(0);
}

main();
