import { prisma } from '../data';
import { verifyPassword } from '../core/password';
import { generateJWT } from '../core/jwt';
import ServiceError from '../core/ServiceError';
import type { UserSummary, UserSummaryList } from '../types/user';
import { getLogger } from '../core/logging';
import { get } from 'http';

export const login = async (
  email: string,
  password: string
): Promise<{ token: string }> => {
  const staffMember = await prisma.user.findUnique({
    where: { email },
    include: { role: true }, 
  });

  if (!staffMember) {
    throw ServiceError.unauthorized('Invalid email or password');
  }

  const isValid = await verifyPassword(password, staffMember.passwordHash);
  if (!isValid) {
    throw ServiceError.unauthorized('Invalid email or password');
  }

  const token = await generateJWT(staffMember);
  return { token };
};
export const getUsersWithRoles = async (  user: { id: number; role: string }): Promise<any> => {
  try{
    getLogger().info("Fetching users with roles" + user.role);
    if (user.role === "Admin") {
      let UserSummaryList;
      UserSummaryList = await prisma.user.findMany();
      return UserSummaryList

    }
  } 
  catch (error) {
      if (error instanceof ServiceError) {
        throw error;
      }
      throw ServiceError.internalServerError("Error fetching sites");
    }
};

