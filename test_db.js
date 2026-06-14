const { PrismaClient } = require('./server/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("Testing database connection...");
  try {
    const start = Date.now();
    const criteria = await prisma.criteria.findFirst();
    console.log(`Success! Time taken: ${Date.now() - start}ms`);
    console.log(criteria);
  } catch (error) {
    console.error("Prisma Error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
