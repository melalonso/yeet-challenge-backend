import type { Transaction, Account, User } from '../../database/database.types';
import type { TransactionType } from '../enums/transaction-type.enum';
import type { DirectionType } from '../enums/direction.enum';

export interface CreateTransactionData {
  id: string;
  accountId: string;
  userId: string;
  type: TransactionType;
  direction: DirectionType;
  amount: string;
  balanceBefore: string;
  balanceAfter: string;
  description?: string;
  externalRef?: string;
}

export interface UpdateAccountBalanceData {
  accountId: string;
  balance: string;
}


export interface TransactionPaginationOptions {
  page: number;
  limit: number;
  offset: number;
  accountId?: string;
  userId?: string;
  type?: TransactionType;
  fromDate?: Date;
  toDate?: Date;
}

export interface ITransactionsRepository {
  findTransactionById(transactionId: string): Promise<Transaction | null>;
  findAccountById(
    accountId: string,
    forUpdate?: boolean,
  ): Promise<Account | null>;
  findUserById(userId: string): Promise<User | null>;
  findTransactionsWithPagination(
    options: TransactionPaginationOptions,
  ): Promise<Transaction[]>;
  countTransactions(
    options: Omit<TransactionPaginationOptions, 'page' | 'limit' | 'offset'>,
  ): Promise<number>;
  createTransactionWithBalanceUpdate(
    transactionData: CreateTransactionData,
    balanceData: UpdateAccountBalanceData,
  ): Promise<Transaction>;
}
