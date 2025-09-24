import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { v4 as uuidv4 } from 'uuid';
import type {
  IUsersRepository,
  CreateUserData,
  UserPaginationOptions,
  UserDetailsData,
} from '../interfaces/users-repository.interface';
import type { User } from '../../database/database.types';

@Injectable()
export class UsersRepository implements IUsersRepository {
  constructor(private readonly db: DatabaseService) {}

  async findUsersWithPagination(
    options: UserPaginationOptions,
  ): Promise<User[]> {
    return this.db.kysely
      .selectFrom('users')
      .selectAll()
      .limit(options.limit)
      .offset(options.offset)
      .orderBy(options.sortField as any, options.sortOrder)
      .execute()
      .catch((error) =>
        this.db.handleDatabaseError(error, 'find users with pagination', {
          options,
        }),
      );
  }

  async countUsers(): Promise<number> {
    return this.db.kysely
      .selectFrom('users')
      .select(({ fn }) => [fn.count<number>('id').as('count')])
      .executeTakeFirstOrThrow()
      .then((result) => result.count)
      .catch((error) => this.db.handleDatabaseError(error, 'count users', {}));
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

  async findUserByUsernameOrEmail(
    username: string,
    email: string,
  ): Promise<User | null> {
    return this.db.kysely
      .selectFrom('users')
      .selectAll()
      .where((eb) =>
        eb.or([eb('username', '=', username), eb('email', '=', email)]),
      )
      .executeTakeFirst()
      .then((result) => result || null)
      .catch((error) =>
        this.db.handleDatabaseError(error, 'find user by username or email', {
          username,
          email,
        }),
      );
  }

  async createUser(data: CreateUserData): Promise<User> {
    const userId = uuidv4();
    const now = new Date();

    return this.db.kysely
      .insertInto('users')
      .values({
        id: userId,
        username: data.username,
        email: data.email,
        status: data.status,
        total_balance: '0.00',
        created_at: now,
        updated_at: now,
      })
      .returningAll()
      .executeTakeFirstOrThrow()
      .catch((error) =>
        this.db.handleDatabaseError(error, 'create user', {
          username: data.username,
          email: data.email,
          status: data.status,
        }),
      );
  }

  async findUserDetailsData(
    userId: string,
    transactionLimit: number,
  ): Promise<UserDetailsData> {
    const [accounts, recentTransactions] = await Promise.all([
      this.db.kysely
        .selectFrom('accounts')
        .selectAll()
        .where('user_id', '=', userId)
        .orderBy('is_default', 'desc')
        .orderBy('created_at', 'desc')
        .execute()
        .catch((error) =>
          this.db.handleDatabaseError(error, 'find user accounts', { userId }),
        ),
      this.db.kysely
        .selectFrom('transactions')
        .selectAll()
        .where('user_id', '=', userId)
        .orderBy('created_at', 'desc')
        .limit(transactionLimit)
        .execute()
        .catch((error) =>
          this.db.handleDatabaseError(error, 'find user recent transactions', {
            userId,
            transactionLimit,
          }),
        ),
    ]);

    return { accounts, recentTransactions };
  }
}
