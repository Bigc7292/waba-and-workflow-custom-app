import { PrismaClient } from '@prisma/client';
import { config } from '../config';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient({
  log: config.nodeEnv === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

if (config.nodeEnv !== 'production') globalForPrisma.prisma = prisma;

export async function connectDatabase() {
  await prisma.$connect();
  console.log('Database connected');
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
  console.log('Database disconnected');
}

export { PrismaClient } from '@prisma/client';