import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

export async function initializeData(): Promise<void> {
  console.log('Initializing connection to the db');
    
  await prisma.$connect();

  console.log('Connection to the db has been established');
}

export async function shutDownData(): Promise<void> {
  console.log('Closing connection to the db');
    
  await prisma.$disconnect();
    
  console.log('Connection to the db has been closed');
}

