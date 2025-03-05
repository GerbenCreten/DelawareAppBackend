import { prisma } from '../data';
import { verifyPassword } from '../core/password';
import { generateJWT } from '../core/jwt';
import ServiceError from '../core/ServiceError';


export const login = async (
  email: string,
  password: string
): Promise<{ token: string; }> => {
  const staffMember = await prisma.user.findUnique({ where: { email } });

  if (!staffMember) {
    throw ServiceError.unauthorized('Invalid email or password');
  }

  const isValid = await verifyPassword(password, staffMember.passwordHash);

  if (!isValid) {
    throw ServiceError.unauthorized('Invalid email or password');
  }

  const token = await generateJWT({
    ...staffMember,
    password_hash: staffMember.passwordHash,
  });

  return {
    token,
  };
};

