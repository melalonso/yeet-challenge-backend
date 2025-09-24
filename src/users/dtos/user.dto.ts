/**
 * Pure domain types for User entity
 * These are lightweight types that can be imported anywhere without dragging AJV
 */

import { UserStatus as UserStatusEnum } from '../enums/user-status.enum';
import { SortOrder as SortOrderEnum } from '../../shared/enums/sort-order.enum';

export type UserStatus = UserStatusEnum;

export interface UserDto {
  id: string;
  username: string;
  email: string;
  status: UserStatus;
  totalBalance: string;
  createdAt: string;
  updatedAt: string;
}

export type SortableUserFields =
  | 'username'
  | 'createdAt'
  | 'status'
  | 'totalBalance';
export type SortOrder = SortOrderEnum;
