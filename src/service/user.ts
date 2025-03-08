import { prisma } from '../data';
import { verifyPassword } from '../core/password';
import { generateJWT } from '../core/jwt';
import ServiceError from '../core/ServiceError';
import type { UserSummary, UserSummaryList } from '../types/user';
import { getLogger } from '../core/logging';
import { get } from 'http';
import c from 'config';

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

export const getUsersWithRoles = async (user: { id: number, role: String }, pageNr: number): Promise<UserSummary[]> => {
  try {
    const userRoles = await prisma.user.findUnique({
      where: { id: user.id },
      select: { userRoles: true },
    });

    if (!userRoles) {
      throw ServiceError.notFound('User not found');
    }
    if (userRoles.userRoles.some(role => role.roleId === 4)) {
      const itemsPerPage = 10;
      const skip = (pageNr - 1) * itemsPerPage;

      let items = await prisma.user.findMany({
        skip,
        take: itemsPerPage,
        select: {
          id: true,
          firstname: true,
          lastname: true,
          userRoles: { select: { roleId: true } },
          status: true,
        },
      });

      // Combine firstname and lastname into name and format output
      const itemSummary = items.map(user => ({
        id: user.id,
        name: `${user.firstname} ${user.lastname}`,
        userRoles: user.userRoles,
        status: user.status,
      }));

      return itemSummary;
    }
    // Add return statement for cases where user does not have the required role
    return [];
  } 
  catch (error) {
    if (error instanceof ServiceError) {
      throw error;
    }
    throw ServiceError.internalServerError("Error fetching sites");
  }
};

