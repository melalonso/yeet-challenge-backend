import type { Account, User } from '../../database/database.types';

export interface CreateAccountData {
  userId: string;
  accountName: string;
  accountType: string;
  currency: string;
  isDefault: boolean;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  offset: number;
}

export interface IAccountsRepository {
  findUserById(userId: string): Promise<User | null>;
  findAccountByUserAndType(
    userId: string,
    accountType: string,
    currency: string,
  ): Promise<Account | null>;
  countUserAccounts(userId: string): Promise<number>;
  createAccount(data: CreateAccountData): Promise<Account>;
  findAccountsByUserId(
    userId: string,
    pagination: PaginationOptions,
  ): Promise<Account[]>;
  findAccountById(accountId: string): Promise<Account | null>;
}
