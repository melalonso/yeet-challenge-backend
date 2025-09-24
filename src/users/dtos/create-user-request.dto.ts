/**
 * DTO for creating a new user
 */

import type { UserStatus } from '../enums/user-status.enum';

export interface CreateUserRequestDto {
  username: string;
  email: string;
  status?: UserStatus;
}
