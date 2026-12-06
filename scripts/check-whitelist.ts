// scripts/check-whitelist.ts
import { config } from "../config/index.js";
import { prisma } from "../core/database.js";

async function checkWhitelist() {
  console.log("Checking IP whitelist status...\n");
  console.log(`Database: ${config.database.url}`);

  try {
    const rows: { ip: string; note: string | null; merchant_id: string | null; added_at: Date }[] = 
      await prisma.$queryRaw`
        SELECT ip, note, merchant_id, added_at 
        FROM "T2tIpWhitelist" 
        ORDER BY added_at DESC
      `;

    console.log(`Total whitelisted IPs: ${rows.length}\n`);

    if (rows.length === 0) {
      console.log("No IPs are currently whitelisted.");
    } else {
      console.log("Whitelisted IPs:\n");
      for (const row of rows) {
        console.log(`  IP: ${row.ip}`);
        console.log(`    Note: ${row.note || 'N/A'}`);
        console.log(`    Merchant: ${row.merchant_id || 'Global'}`);
        console.log(`    Added: ${row.added_at}`);
        console.log();
      }
    }

    // Check specifically for the IPs in question
    const targetIps = ["216.24.57.16", "216.24.57.18"];
    console.log("\nChecking specific IPs:\n");
    for (const ip of targetIps) {
      const found = rows.find(r => r.ip === ip);
      if (found) {
        console.log(`  ${ip}: ✓ WHITELISTED`);
        console.log(`    Note: ${found.note || 'N/A'}`);
        console.log(`    Merchant: ${found.merchant_id || 'Global'}`);
      } else {
        console.log(`  ${ip}: ✗ NOT WHITELISTED`);
      }
      console.log();
    }

    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

checkWhitelist();
