import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const entries = [
    { ipAddress: "10.0.0.0/8",   label: "Render internal network (webhook proxy)" },
    { ipAddress: "172.16.0.0/12", label: "Render/cloud private network" },
    { ipAddress: "0.0.0.0/0",    label: "All IPs — signature-authenticated routes only" },
  ];

  for (const e of entries) {
    // Check if already exists
    const existing = await (prisma as any).ipWhitelistEntry.findFirst({
      where: { ipAddress: e.ipAddress },
    });
    if (existing) {
      console.log(`already exists: ${e.ipAddress}`);
      continue;
    }
    const r = await (prisma as any).ipWhitelistEntry.create({ data: e });
    console.log(`added: ${r.ipAddress} — ${r.label}`);
  }
}

main()
  .catch((e) => console.error("ERROR:", e.message))
  .finally(() => prisma.$disconnect());
