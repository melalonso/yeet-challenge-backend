import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { v4 as uuidv4 } from 'uuid';
import { AccountStatus } from '../enums/account-status.enum';
import type {
  IAccountsRepository,
  CreateAccountData,
  PaginationOptions,
} from '../interfaces/accounts-repository.interface';
import type { Account, User } from '../../database/database.types';

@Injectable()
export class AccountsRepository implements IAccountsRepository {
  constructor(private readonly db: DatabaseService) {}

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

  async findAccountByUserAndType(
    userId: string,
    accountType: string,
    currency: string,
  ): Promise<Account | null> {
    return this.db.kysely
      .selectFrom('accounts')
      .selectAll()
      .where('user_id', '=', userId)
      .where('account_type', '=', accountType)
      .where('currency', '=', currency)
      .executeTakeFirst()
      .then((result) => result || null)
      .catch((error) =>
        this.db.handleDatabaseError(error, 'find account by user and type', {
          userId,
          accountType,
          currency,
        }),
      );
  }

  async countUserAccounts(userId: string): Promise<number> {
    return this.db.kysely
      .selectFrom('accounts')
      .select(({ fn }) => [fn.count<number>('id').as('count')])
      .where('user_id', '=', userId)
      .executeTakeFirstOrThrow()
      .then((result) => result.count)
      .catch((error) =>
        this.db.handleDatabaseError(error, 'count user accounts', { userId }),
      );
  }

  async createAccount(data: CreateAccountData): Promise<Account> {
    return this.db.kysely
      .transaction()
      .execute(async (trx) => {
        // Lock user for update to prevent race conditions
        const user = await trx
          .selectFrom('users')
          .select('id')
          .where('id', '=', data.userId)
          .forUpdate()
          .executeTakeFirst()
          .catch((error) =>
            this.db.handleDatabaseError(
              error,
              'lock user for account creation',
              {
                userId: data.userId,
                operation: 'createAccount',
              },
            ),
          );

        if (!user) {
          throw new Error(
            `User with ID ${data.userId} not found during account creation`,
          );
        }

        // Create the account
        const newAccount = await trx
          .insertInto('accounts')
          .values({
            id: uuidv4(),
            user_id: data.userId,
            account_name: data.accountName,
            account_type: data.accountType,
            currency: data.currency,
            balance: '0.00',
            status: AccountStatus.ACTIVE,
            is_default: data.isDefault,
          })
          .returningAll()
          .executeTakeFirstOrThrow()
          .catch((error) =>
            this.db.handleDatabaseError(error, 'insert new account', {
              userId: data.userId,
              accountType: data.accountType,
              currency: data.currency,
              operation: 'createAccount',
            }),
          );

        return newAccount;
      })
      .catch((error) => {
        // If it's our custom user not found error, re-throw it
        if (
          error.message.includes('User with ID') &&
          error.message.includes('not found')
        ) {
          throw error;
        }
        // Otherwise, handle as database error
        this.db.handleDatabaseError(error, 'create account transaction', {
          userId: data.userId,
          accountType: data.accountType,
          currency: data.currency,
        });
      });
  }

  async findAccountsByUserId(
    userId: string,
    pagination: PaginationOptions,
  ): Promise<Account[]> {
    return this.db.kysely
      .selectFrom('accounts')
      .selectAll()
      .where('user_id', '=', userId)
      .orderBy('is_default', 'desc')
      .orderBy('created_at', 'desc')
      .limit(pagination.limit)
      .offset(pagination.offset)
      .execute()
      .catch((error) =>
        this.db.handleDatabaseError(error, 'find accounts by user id', {
          userId,
          pagination,
        }),
      );
  }

  async findAccountById(accountId: string): Promise<Account | null> {
    return this.db.kysely
      .selectFrom('accounts')
      .selectAll()
      .where('id', '=', accountId)
      .executeTakeFirst()
      .then((result) => result || null)
      .catch((error) =>
        this.db.handleDatabaseError(error, 'find account by id', { accountId }),
      );
  }
}
