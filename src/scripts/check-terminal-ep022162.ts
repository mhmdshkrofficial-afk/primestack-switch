import { prisma } from "../core/database.js";

async function check() {
  const t = await prisma.terminal.findFirst({
    where: { tid: "EP022162" },
    include: { merchant: true },
  });
  console.log(JSON.stringify(t, null, 2));
  await prisma.$disconnect();
}
check();
