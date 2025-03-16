import type { Prisma } from '@prisma/client'; // 👈
import type { Entity, ListResponse } from './common.ts';

export interface User extends Entity {
  email: string;
  password_hash: string;
}

export interface LoginRequest {
    email: string;
    password: string;
  }
  
  export interface LoginResponse {
    token: string;
  }
export interface PublicUser extends Pick<User, 'id' | 'email'> {}

export interface UserSummary{
  id: number;
  name: string;
  role: string;
  status: boolean;
}
export interface createUserSchema {
  
}

export interface SearchUsersCriteria {
	searchTerm?: string;
	selectedRoles?: { id: number; name: string }[];
	statusFilter?: "active" | "inactive";
	page?: number;
	pageSize?: number;
}
