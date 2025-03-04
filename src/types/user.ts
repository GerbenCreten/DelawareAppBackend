import type { Prisma } from '@prisma/client'; // 👈
import type { Entity, ListResponse } from './common.ts';

export interface User extends Entity {
  name: string;
  email: string;
  password_hash: string;
  roles: Prisma.JsonValue;
}
