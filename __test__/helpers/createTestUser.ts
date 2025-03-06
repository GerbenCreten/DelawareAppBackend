import { prisma } from '../../src/data';
import { hashPassword } from '../../src/core/password';

export async function createTestUser({
  email = 'test@example.com',
  password = 'password123',
  roleName = 'USER',
} = {}) {
  await prisma.user.deleteMany({ where: { email } });
  await prisma.address.deleteMany();
  await prisma.role.deleteMany();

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

  const role = await prisma.role.create({
    data: { name: roleName },
  });

  const user = await prisma.user.create({
    data: {
      firstname: 'Test',
      lastname: 'User',
      dateOfBirth: new Date('2000-01-01'),
      email,
      phone: '123456789',
      passwordHash: await hashPassword(password),
      status: true,
      address: { connect: { id: address.id } },
      role: { connect: { id: role.id } },
    },
  });

  return { user, password }; 
}
