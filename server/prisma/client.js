const { PrismaClient } = require('@prisma/client');

// Prisma client initialization with optimized pooling options natively handled
const prisma = new PrismaClient({
  log: ['error', 'warn'],
});

module.exports = prisma;
