import { prisma } from "./src/core/database.js";
import bcrypt from "bcryptjs";

async function main() {
  const user = await prisma.user.findFirst({
    where: { email: "admin@primestack.com" },
    select: {
      email: true,
      portalPinHash: true,
    },
  });

  console.log("User:", user?.email);
  console.log("PIN Hash:", user?.portalPinHash);
  
  // Try common PINs
  const commonPins = [
    "000000", "123456", "654321", "111111", "000000000000",
    "111111111111", "999999", "123456789012"
  ];
  
  for (const pin of commonPins) {
    const valid = await bcrypt.compare(pin, user?.portalPinHash || "");
    console.log(`PIN '${pin}': ${valid ? "VALID" : "invalid"}`);
  }
  
  process.exit(0);
}

main();
