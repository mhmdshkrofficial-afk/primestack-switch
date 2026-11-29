import { executeWisePayout } from "./src/modules/wallet/wise-outbound.ts";
import { prisma } from "./src/core/database.js";

const accountNumber = process.argv[2] || "029905003783";
const amount = process.argv[3] || "52262.34";

console.log(`Sending ${amount} USD to account ${accountNumber}...`);

try {
  const result = await executeWisePayout({
    amount: amount,
    currency: "USD",
    reference: `PAYOUT-${Date.now()}`,
    description: "Payout to LOUIS CALTEN USA account",
    postedBy: "system",
    recipient: {
      accountHolderName: "LOUIS CALTEN",
      accountNumber: accountNumber,
      swiftCode: "ICICINBBXXX",
      country: "US",
      address: {
        firstLine: "123 Main Street",
        city: "New York",
        state: "NY",
        postCode: "10001",
        country: "US"
      }
    }
  });

  console.log("\n=== PAYOUT RESULT ===");
  console.log("Reference:", result.reference);
  console.log("Status:", result.status);
  console.log("Amount:", result.amount, result.currency);
  console.log("Wise Transfer ID:", result.wiseTransferId);
  console.log("Message:", result.message);
  console.log("=====================");
  
  await prisma.$disconnect();
  process.exit(0);
} catch (error) {
  console.error("Error:", error.message);
  await prisma.$disconnect();
  process.exit(1);
}
