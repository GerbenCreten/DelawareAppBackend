import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

await prisma.user.createMany({
    data: [
      {
        id: 1,
        email: "gerben@gmail.com",
        password_hash: "password",
      },
    ],
  });