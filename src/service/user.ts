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
export const getUsersWithRoles = async (  user: { id: number, role: String }): Promise<any> => {
  try{
    const userRoles = await prisma.user.findUnique({
      where: { id: user.id },
      select: { userRoles: true },
    });
    console.log(userRoles);

    if (!userRoles) {
      throw ServiceError.notFound('User not found');
    }
    getLogger().info("Fetching users with roles" + user.role);
    if (userRoles.userRoles.some(role => role.roleId === 4)) {
      let UserSummaryList;
      UserSummaryList = await prisma.user.findMany({
        select: {
          id: true,
          firstname: true,
          lastname: true,
          userRoles: { select: { roleId: true } },
          status: true,
        },
      });

      // Combine firstname and lastname into name and format output
      UserSummaryList = UserSummaryList.map(user => ({
        id: user.id,
        name: `${user.firstname} ${user.lastname}`,
        userRoles: user.userRoles,
        status: user.status,
      }));

      return { UserSummaryList };
    }
  } 
  catch (error) {
      if (error instanceof ServiceError) {
        throw error;
      }
      throw ServiceError.internalServerError("Error fetching sites");
    }
};

