import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import type {
  ITransactionsRepository,
  CreateTransactionData,
  UpdateAccountBalanceData,
  TransactionPaginationOptions,
} from '../interfaces/transactions-repository.interface';
import type { Transaction, Account, User } from '../../database/database.types';

@Injectable()
export class TransactionsRepository implements ITransactionsRepository {
  constructor(private readonly db: DatabaseService) {}

  async findTransactionById(
    transactionId: string,
  ): Promise<Transaction | null> {
    return this.db.kysely
      .selectFrom('transactions')
      .selectAll()
      .where('id', '=', transactionId)
      .executeTakeFirst()
      .then((result) => result || null)
      .catch((error) =>
        this.db.handleDatabaseError(error, 'find transaction by id', {
          transactionId,
        }),
      );
  }

  async findAccountById(
    accountId: string,
    forUpdate = false,
  ): Promise<Account | null> {
    let query = this.db.kysely
      .selectFrom('accounts')
      .selectAll()
      .where('id', '=', accountId);

    if (forUpdate) {
      query = query.forUpdate();
    }

    return query
      .executeTakeFirst()
      .then((result) => result || null)
      .catch((error) =>
        this.db.handleDatabaseError(error, 'find account by id', {
          accountId,
          forUpdate,
        }),
      );
  }

  async findUserById(userId: string): Promise<User | null> {
    return this.db.kysely
      .selectFrom('users')
      .selectAll()
      .where('id', '=', userId)
      .executeTakeFirst()
      .then((result) => result || null)
      .catch((error) =>
        this.db.handleDatabaseError(error, 'find user by id', { userId }),
      );
  }

  async findTransactionsWithPagination(
    options: TransactionPaginationOptions,
  ): Promise<Transaction[]> {
    let query = this.db.kysely
      .selectFrom('transactions')
      .selectAll()
      .limit(options.limit)
      .offset(options.offset)
      .orderBy('created_at', 'desc');

    // Apply filters
    if (options.accountId) {
      query = query.where('account_id', '=', options.accountId);
    }

    if (options.userId) {
      query = query.where('user_id', '=', options.userId);
    }

    if (options.type) {
      query = query.where('type', '=', options.type);
    }

    if (options.fromDate) {
      query = query.where('created_at', '>=', options.fromDate);
    }

    if (options.toDate) {
      query = query.where('created_at', '<=', options.toDate);
    }

    return query
      .execute()
      .catch((error) =>
        this.db.handleDatabaseError(
          error,
          'find transactions with pagination',
          { options },
        ),
      );
  }

  async countTransactions(
    options: Omit<TransactionPaginationOptions, 'page' | 'limit' | 'offset'>,
  ): Promise<number> {
    let query = this.db.kysely
      .selectFrom('transactions')
      .select(({ fn }) => [fn.count<number>('id').as('count')]);

    // Apply filters
    if (options.accountId) {
      query = query.where('account_id', '=', options.accountId);
    }

    if (options.userId) {
      query = query.where('user_id', '=', options.userId);
    }

    if (options.type) {
      query = query.where('type', '=', options.type);
    }

    if (options.fromDate) {
      query = query.where('created_at', '>=', options.fromDate);
    }

    if (options.toDate) {
      query = query.where('created_at', '<=', options.toDate);
    }

    return query
      .executeTakeFirstOrThrow()
      .then((result) => result.count)
      .catch((error) =>
        this.db.handleDatabaseError(error, 'count transactions', { options }),
      );
  }

  async createTransactionWithBalanceUpdate(
    transactionData: CreateTransactionData,
    balanceData: UpdateAccountBalanceData,
  ): Promise<Transaction> {
    return this.db.kysely
      .transaction()
      .execute(async (trx) => {
        // Update account balance
        await trx
          .updateTable('accounts')
          .set({
            balance: balanceData.balance,
            updated_at: new Date(),
          })
          .where('id', '=', balanceData.accountId)
          .execute();

        // Create transaction record
        const newTransaction = await trx
          .insertInto('transactions')
          .values({
            id: transactionData.id,
            account_id: transactionData.accountId,
            user_id: transactionData.userId,
            type: transactionData.type,
            direction: transactionData.direction,
            amount: transactionData.amount,
            balance_before: transactionData.balanceBefore,
            balance_after: transactionData.balanceAfter,
            description: transactionData.description || null,
            external_ref: transactionData.externalRef || null,
          })
          .returningAll()
          .executeTakeFirstOrThrow();

        return newTransaction;
      })
      .catch((error) =>
        this.db.handleDatabaseError(
          error,
          'create transaction with balance update',
          {
            transactionId: transactionData.id,
            accountId: transactionData.accountId,
          },
        ),
      );
  }
}
