// scripts/get-terminal-details.ts
import { prisma } from "../core/database.js";
import { logger } from "../core/logger.js";

async function getTerminalDetails() {
  console.log("=".repeat(80));
  console.log("POS TERMINAL DEVICE DETAILS REPORT");
  console.log("=".repeat(80));
  console.log();

  try {
    // Get all active terminals
    const terminals = await prisma.terminal.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      include: {
        merchant: {
          select: {
            id: true,
            code: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        accounts: {
          where: {
            currency: "USD",
          },
          select: {
            code: true,
            balance: true,
          },
        },
      },
    });

    console.log(`Total Active Terminals: ${terminals.length}`);
    console.log();

    for (const terminal of terminals) {
      console.log("-".repeat(80));
      console.log(`TERMINAL: ${terminal.tid}`);
      console.log("-".repeat(80));
      console.log(`1. SERIAL NO:           ${terminal.serialNumber || "N/A"}`);
      console.log(`2. POS TERMINAL (TID):  ${terminal.tid}`);
      console.log(`3. POS MODEL:           ${terminal.model || "N/A"}`);
      console.log(`4. ISY NO:              ${terminal.merchant.id} (${terminal.merchant.code})`);
      console.log(`5. SOFTWARE VER:        ${terminal.osVersion || "N/A"} / ${terminal.firmwareVersion || "N/A"}`);
      console.log();
      console.log("NETWORK CONFIGURATION:");
      console.log(`6. HOST IP:             ${terminal.config?.hostIp || "N/A"}`);
      console.log(`7. HOST PORT:           ${terminal.config?.hostPort || "9000"}`);
      console.log(`8. GATEWAY:             ${terminal.config?.gateway || "N/A"}`);
      console.log(`9. SUBNET MASK:         ${terminal.config?.subnetMask || "N/A"}`);
      console.log(`10. SIM OPERATOR:       ${terminal.config?.simOperator || "N/A"}`);
      console.log(`11. IMSI:               ${terminal.config?.imsi || "N/A"}`);
      console.log(`12. IMEI:               ${terminal.config?.imei || "N/A"}`);
      console.log(`13. SIM ID (ICCID):     ${terminal.config?.simId || "N/A"}`);
      console.log(`14. DNS1 / DNS2:        ${terminal.config?.dns1 || "N/A"} / ${terminal.config?.dns2 || "N/A"}`);
      console.log(`15. DUAL STACK IP:      ${terminal.config?.ipv6 || "N/A"} / ${terminal.config?.ipv4 || "N/A"}`);
      console.log();
      console.log("FINANCIAL INFORMATION:");
      const usdAccount = terminal.accounts.find(a => a.code.includes("USD"));
      if (usdAccount) {
        console.log(`    USD BALANCE:        $${usdAccount.balance}`);
      }
      console.log();
      console.log(`MERCHANT:             ${terminal.merchant.name || terminal.merchant.code}`);
      console.log(`EMAIL:                ${terminal.merchant.email || "N/A"}`);
      console.log(`PHONE:                ${terminal.merchant.phone || "N/A"}`);
      console.log();
      console.log(`REGISTERED AT:        ${terminal.createdAt}`);
      console.log(`UPDATED AT:           ${terminal.updatedAt}`);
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

getTerminalDetails();
