import { SortOrder } from '@/shared/enums/sort-order.enum';
import type { User, Account, Transaction } from '../../database/database.types';
import type { UserStatus } from '../enums/user-status.enum';

export interface CreateUserData {
  username: string;
  email: string;
  status: UserStatus;
}

export interface UserPaginationOptions {
  page: number;
  limit: number;
  offset: number;
  sortField: string;
  sortOrder: SortOrder;
}

export interface UserDetailsData {
  accounts: Account[];
  recentTransactions: Transaction[];
}

export interface IUsersRepository {
  findUsersWithPagination(options: UserPaginationOptions): Promise<User[]>;
  countUsers(): Promise<number>;
  findUserById(userId: string): Promise<User | null>;
  findUserByUsernameOrEmail(
    username: string,
    email: string,
  ): Promise<User | null>;
  createUser(data: CreateUserData): Promise<User>;
  findUserDetailsData(
    userId: string,
    transactionLimit: number,
  ): Promise<UserDetailsData>;
}
