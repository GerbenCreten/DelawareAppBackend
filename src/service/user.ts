import { prisma } from '../data';
import { hashPassword, verifyPassword } from '../core/password';
import { generateJWT } from '../core/jwt';
import ServiceError from '../core/ServiceError';
import type { UserSummary } from '../types/user';
import { getLogger } from '../core/logging';
import { get } from 'http';
import c from 'config';
import { syslog } from 'winston/lib/winston/config';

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
   
    getLogger().info("role " + user.role);
    if (user.role == "Admin") {
      const itemsPerPage = 10;
      const skip = (pageNr - 1) * itemsPerPage;

      let items = await prisma.user.findMany({
        skip,
        take: itemsPerPage,
        select: {
          id: true,
          firstname: true,
          lastname: true,
          role: true,
          status: true,
        },
      });
      

      // Combine firstname and lastname into name and format output
      const itemSummary = items.map(user => ({
        id: user.id,
        name: `${user.firstname} ${user.lastname}`,
        role : user.role.name,
        status: user.status,
      }));

      return itemSummary;
    }
    else {
      throw ServiceError.forbidden("Only admins can view users");
    }
  } 
  catch (error) {
    if (error instanceof ServiceError) {
      throw error;
    }
    throw ServiceError.internalServerError("Error fetching sites");
  }
};

export async function createUser(
  user: { id: number; role: string },
  data: { firstname: string; lastname: string; birthDate: string; addressId: number;
     email: string; gsm?: string; roleid: number; password: string, country: string, place: string, street: string, number: string, postcode: string }
) {
  if (user.role !== "Admin") {
    throw ServiceError.forbidden("Only admins can create a user");
  }

  if (data.roleid === 3 && !data.gsm) {
    throw ServiceError.validationFailed("GSM is mandatory for technicians");
  }
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (existingUser) {
    throw ServiceError.validationFailed("Email is already in use");
  }
  const birthDate = new Date(data.birthDate);
  const hashedPassword = await hashPassword(data.password);
  const adressData = await prisma.address.create({
    data: {
      country: data.country,
      place: data.place,
      street: data.street,
      number: data.number,
      postcode: data.postcode,
      countryCode: data.country,
    },
  });
  const userData = await prisma.user.create({
    data: {
      firstname: data.firstname,
      lastname: data.lastname,
      dateOfBirth: birthDate,
      email: data.email,
      phone: data.gsm,
      status: true,
      passwordHash:  hashedPassword,
      addressId: adressData.id,
      roleId: data.roleid,
    },
  });
  //remove password from response
  const { passwordHash, ...userWithoutPassword } = userData;
  return userWithoutPassword;
}

export async function updateUser(
  user: { id: number; role: string },
  userId: number,
  data: { firstname?: string; lastname?: string; birthDate?: string; email?: string; gsm?: string; roleid?: number; status?: boolean, country?: string, place?: string, street?: string, number?: string, postcode?: string }
) {
  if (user.role !== "Admin") {
    throw ServiceError.forbidden("Only admins can update a user");
  }

  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
    include: { address: true },
  });
  if (!existingUser) {
    throw ServiceError.notFound("User not found");
  }
  if (data.country || data.place || data.street || data.number || data.postcode) {
    await prisma.address.update({
      where: { id: existingUser.addressId },
      data: {
        country: data.country ?? existingUser.address.country,
        place: data.place ?? existingUser.address.place,
        street: data.street ?? existingUser.address.street,
        number: data.number ?? existingUser.address.number,
        postcode: data.postcode ?? existingUser.address.postcode,
      },
    });
  }
  
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      firstname: data.firstname ?? existingUser.firstname,
      lastname: data.lastname ?? existingUser.lastname,
      dateOfBirth: data.birthDate ? new Date(data.birthDate) : existingUser.dateOfBirth,
      email: data.email ?? existingUser.email,
      phone: data.gsm ?? existingUser.phone,
      roleId: data.roleid ?? existingUser.roleId,
      status: data.status ?? existingUser.status,
    },
    include: { address: true },
  });
  
  // Flatten address information
  const { address, ...userWithoutAddressId } = updatedUser;
  return { ...userWithoutAddressId, ...address };
}

export async function getUserById(
  user: { id: number; role: string },
  userId: number
) {
  if (user.role !== "Admin") {
    throw ServiceError.forbidden("Only admins can view user details");
  }

  const userDetails = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstname: true,
      lastname: true,
      dateOfBirth: true,
      email: true,
      phone: true,
      status: true,
      roleId: true,
      address: {
        select: {
          country: true,
          place: true,
          street: true,
          number: true,
          postcode: true,
        },
      },
    },
  });

  if (!userDetails) {
    throw ServiceError.notFound("User not found");
  }

  // Flatten address information
  const { address, ...userWithoutAddressId } = userDetails;
  return { ...userWithoutAddressId, ...address };
}

