import { prisma } from "./src/core/database.js";
import bcrypt from "bcryptjs";

async function main() {
  const pin = "000000000000"; // 12-digit PIN
  const pinHash = await bcrypt.hash(pin, 10);
  
  console.log("Resetting PIN for admin@primestack.com");
  console.log("New PIN: " + pin);
  console.log("New PIN Hash: " + pinHash);
  
  const result = await prisma.user.update({
    where: { email: "admin@primestack.com" },
    data: { portalPinHash: pinHash },
    select: { email: true, portalPinHash: true },
  });
  
  console.log("Updated user:", result);
  
  // Verify
  const valid = await bcrypt.compare(pin, pinHash);
  console.log("PIN verification: " + (valid ? "SUCCESS" : "FAILED"));
  
  process.exit(0);
}

main();
