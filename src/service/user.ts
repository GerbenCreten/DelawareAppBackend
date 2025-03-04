import { hashPassword, verifyPassword } from '../core/password';
import { generateJWT } from '../core/jwt';
import { prisma } from '../data';
import ServiceError from '../core/serviceError'; 


export const login = async (
    email: string,
    password: string,
  ): Promise<string> => {
    const user = await prisma.user.findUnique({ where: { email } }); // 👈 2
  
    if (!user) {
      // DO NOT expose we don't know the user
      throw ServiceError.unauthorized(
        'The given email and password do not match',
      );
    }
  
    const passwordValid = await verifyPassword(password, user.password_hash);
  
    if (!passwordValid) {
      // DO NOT expose we know the user but an invalid password was given
      throw ServiceError.unauthorized(
        'The given email and password do not match',
      );
    }
  
    return await generateJWT(user); // 👈 6
  };