import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const rows = await prisma.$queryRaw`
  SELECT id, code, "legalName", status
  FROM "Merchant"
  ORDER BY "createdAt" ASC
  LIMIT 10
`;
console.log(JSON.stringify(rows, null, 2));
await prisma.$disconnect();
