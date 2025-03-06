import { prisma } from '../data';
import { verifyPassword } from '../core/password';
import { generateJWT } from '../core/jwt';
import ServiceError from '../core/ServiceError';

export const login = async (
  email: string,
  password: string
): Promise<{ token: string }> => {
  // Include the role in the query so that generateJWT can access user.role.name
  const staffMember = await prisma.user.findUnique({
    where: { email },
    include: { role: true }, // fetch the related role
  });

  if (!staffMember) {
    throw ServiceError.unauthorized('Invalid email or password');
  }

  const isValid = await verifyPassword(password, staffMember.passwordHash);
  if (!isValid) {
    throw ServiceError.unauthorized('Invalid email or password');
  }

  // Generate the token using the full staffMember data (including role)
  const token = await generateJWT(staffMember);
  return { token };
};
