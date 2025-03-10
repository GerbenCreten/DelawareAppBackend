import { prisma } from '../../src/data';
import { hashPassword } from '../../src/core/password';

interface CreateTestUserOptions {
  email?: string;
  password?: string;
  roleName?: string;
  firstname?: string;
  lastname?: string;
}

export async function createTestUser({
  email = 'test@example.com',
  password = 'password123',
  roleName = 'USER',
  firstname = 'Test',
  lastname = 'User',
}: CreateTestUserOptions = {}) {
  await prisma.user.deleteMany({ where: { email } });

  const address = await prisma.address.create({
    data: {
      country: 'Belgium',
      place: 'Ghent',
      street: 'Main Street',
      number: '12A',
      postcode: '9000',
      countryCode: 'BE',
    },
  });

  let role = await prisma.role.findUnique({ where: { name: roleName } });
  if (!role) {
    role = await prisma.role.create({
      data: { name: roleName },
    });
  }

  const user = await prisma.user.create({
    data: {
      firstname,
      lastname,
      dateOfBirth: new Date('2000-01-01'),
      email,
      phone: '123456789',
      passwordHash: await hashPassword(password),
      status: true,
      address: { connect: { id: address.id } },
      role: { connect: { id: role.id } },
    },
  });

  return { user, password, address };
}
