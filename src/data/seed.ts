import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../core/password';

const prisma = new PrismaClient();

async function main() {
  const password_hash = await hashPassword('12345678');

  await prisma.user.createMany({
    data: [
      {
        id: 1,
        email: "gerben@gmail.com",
        password_hash: password_hash,
      },
      {
        id: 2,
        email: "hase@gmail.com",
        password_hash: password_hash,
      },
    ],
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
