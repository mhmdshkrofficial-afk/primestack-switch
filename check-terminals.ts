import { prisma } from "./src/core/database.js";

async function main() {
  await prisma.$connect();
  const terminals = await prisma.terminal.findMany();
  
  console.log("Terminals:\n");
  for (const t of terminals) {
    console.log("TID:", t.tid);
    console.log("MID:", t.mid);
    console.log("Serial:", t.serialNumber);
    console.log("Model:", t.model);
    console.log("Status:", t.status);
    console.log("Config:", JSON.stringify(t.config, null, 2));
    console.log("");
  }
  
  process.exit(0);
}

main();
