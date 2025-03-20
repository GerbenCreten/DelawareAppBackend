import { prisma } from "../data";
import { hashPassword, verifyPassword } from "../core/password";
import { generateJWT } from "../core/jwt";
import ServiceError from "../core/ServiceError";
import type { UserSummary } from "../types/user";

export const login = async (
  email: string,
  password: string
): Promise<{ token: string }> => {
  const staffMember = await prisma.user.findUnique({
    where: { email },
    include: { role: true },
  });

  if (!staffMember) {
    throw ServiceError.unauthorized("Invalid email or password");
  }

  const isValid = await verifyPassword(password, staffMember.passwordHash);
  if (!isValid) {
    throw ServiceError.unauthorized("Invalid email or password");
  }

  const token = await generateJWT(staffMember);
  return { token };
};

export const getUsersWithRoles = async (
  user: { id: number; role: string },
  pageNr: number
): Promise<UserSummary[]> => {
  try {
    if (user.role === "Admin") {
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

      const itemSummary = items.map((u) => ({
        id: u.id,
        name: `${u.firstname} ${u.lastname}`,
        role: u.role.name,
        status: u.status,
      }));

      return itemSummary;
    } else {
      throw ServiceError.forbidden("Only admins can view users");
    }
  } catch (error) {
    if (error instanceof ServiceError) {
      throw error;
    }
    throw ServiceError.internalServerError("Error fetching users");
  }
};

export async function createUser(
  user: { id: number; role: string },
  data: {
    firstname: string;
    lastname: string;
    birthDate: string;
    addressId: number;
    email: string;
    gsm?: string;
    roleid: number;
    password: string;
    country: string;
    place: string;
    street: string;
    number: string;
    postcode: string;
  }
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
      passwordHash: hashedPassword,
      addressId: adressData.id, // Use the newly created address id
      roleId: data.roleid,
    },
  });
  const { passwordHash, ...userWithoutPassword } = userData;
  return userWithoutPassword;
}

export async function updateUser(
  user: { id: number; role: string },
  userId: number,
  data: {
    firstname?: string;
    lastname?: string;
    birthDate?: string;
    email?: string;
    gsm?: string;
    roleid?: number;
    status?: boolean;
    country?: string;
    place?: string;
    street?: string;
    number?: string;
    postcode?: string;
  }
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

export async function getResponsibleUsers(user: { id: number; role: string }) {
  if (user.role !== "Manager") {
    throw ServiceError.forbidden("Only managers can access this endpoint");
  }
  try {
    const responsibleUsers = await prisma.user.findMany({
      where: {
        role: { name: "Responsible" },
      },
      select: {
        id: true,
        firstname: true,
        lastname: true,
        email: true,
      },
    });
    return responsibleUsers;
  } catch (error) {
    throw ServiceError.internalServerError("Error fetching responsible users");
  }
}

export async function getTotalUserCount(user: { id: number; role: string }): Promise<number> {
  if (user.role !== "Admin") {
    throw ServiceError.forbidden("Only admins can view user count");
  }

  const totalUsers = await prisma.user.count();
  return Math.ceil(totalUsers / 10); // Divide by items per page (10) and round up
}

export async function searchUsers(
  user: { id: number; role: string },
  criteria: {
    searchTerm?: string;
    selectedRoles?: { id: number; name: string }[];
    statusFilter?: string;
    page?: number;
    pageSize?: number;
  }
) {
  if (user.role !== "Admin") {
    throw ServiceError.forbidden("Only admins can search users");
  }
  const { searchTerm = "", selectedRoles = [], statusFilter, page = 1, pageSize = 10 } = criteria;
  const roleIds = selectedRoles.map((r) => r.id);
  let status: boolean | undefined;
  if (statusFilter === "active") status = true;
  else if (statusFilter === "inactive") status = false;

  let whereClause: any = {};
  if (searchTerm) {
    whereClause.OR = [
      { firstname: { contains: searchTerm } },
      { lastname: { contains: searchTerm } },
      { email: { contains: searchTerm } },
    ];
  }
  if (roleIds.length) {
    whereClause.roleId = { in: roleIds };
  }
  if (typeof status === "boolean") {
    whereClause.status = status;
  }
  const skip = (page - 1) * pageSize;
  const [items, totalCount] = await Promise.all([
    prisma.user.findMany({
      skip,
      take: pageSize,
      where: whereClause,
      select: {
        id: true,
        firstname: true,
        lastname: true,
        role: true,
        status: true,
      },
    }),
    prisma.user.count({ where: whereClause }),
  ]);

  const totalPages = Math.ceil(totalCount / pageSize);
  const list = items.map((u) => ({
    id: u.id,
    name: `${u.firstname} ${u.lastname}`,
    role: u.role.name,
    status: u.status,
  }));
  return { items: list, totalPages };
}

export async function getTechnicians(user: { id: number; role: string }) {
  try {
    const technicians = await prisma.user.findMany({
      where: {
        role: { name: "Technician" },
      },
      select: {
        id: true,
        firstname: true,
        lastname: true,
        email: true,
      },
    });
    return technicians;
  } catch (error) {
    throw ServiceError.internalServerError("Error fetching technicians");
  }
}
