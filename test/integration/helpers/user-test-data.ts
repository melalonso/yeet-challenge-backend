import { v4 as uuidv4 } from 'uuid';
import { Kysely } from 'kysely';
import type {
  Database,
  NewUser,
  NewAccount,
  NewTransaction,
} from '../../../src/database/database.types';
import { TransactionType } from '../../../src/transactions/enums/transaction-type.enum';
import { UserStatus } from '../../../src/users/enums/user-status.enum';
import { AccountStatus } from '../../../src/accounts/enums/account-status.enum';

/**
 * Create a test user with default or custom properties
 * @param db The Kysely database instance
 * @param overrides Optional properties to override defaults
 * @returns The created user with ID
 */
export async function createTestUser(
  db: Kysely<Database>,
  overrides: Partial<NewUser> = {},
): Promise<NewUser & { id: string }> {
  const userId = uuidv4();
  const timestamp = Date.now();

  const user: NewUser = {
    id: userId,
    username: `testuser_${timestamp}`,
    email: `test_${timestamp}@example.com`,
    status: UserStatus.ACTIVE,
    total_balance: '100.00',
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  };

  await db
    .insertInto('users')
    .values(user as any)
    .execute();

  return user as NewUser & { id: string };
}

/**
 * Create multiple test users with default or custom properties
 * @param db The Kysely database instance
 * @param count Number of users to create
 * @param userFactory Optional function to customize each user
 * @returns Array of created users with IDs
 */
export async function createTestUsers(
  db: Kysely<Database>,
  count: number,
  userFactory?: (index: number) => Partial<NewUser>,
): Promise<Array<NewUser & { id: string }>> {
  const users: Array<NewUser & { id: string }> = [];

  for (let i = 0; i < count; i++) {
    const customProps = userFactory ? userFactory(i) : {};
    const user = await createTestUser(db, customProps);
    users.push(user);
  }

  return users;
}

/**
 * Create a test account with default or custom properties
 * @param db The Kysely database instance
 * @param userId The user ID to associate the account with
 * @param overrides Optional properties to override defaults
 * @returns The created account with ID
 */
export async function createTestAccount(
  db: Kysely<Database>,
  userId: string,
  overrides: Partial<NewAccount> = {},
): Promise<NewAccount & { id: string }> {
  const accountId = uuidv4();
  const timestamp = Date.now();

  const account: NewAccount = {
    id: accountId,
    user_id: userId,
    account_name: `Test Account ${timestamp}`,
    account_type: 'main',
    currency: 'USD',
    balance: '100.00',
    status: AccountStatus.ACTIVE,
    is_default: false,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  };

  await db
    .insertInto('accounts')
    .values(account as any)
    .execute();

  return account as NewAccount & { id: string };
}

/**
 * Create multiple test accounts for a user
 * @param db The Kysely database instance
 * @param userId The user ID to associate the accounts with
 * @param count Number of accounts to create
 * @param accountFactory Optional function to customize each account
 * @returns Array of created accounts with IDs
 */
export async function createTestAccounts(
  db: Kysely<Database>,
  userId: string,
  count: number,
  accountFactory?: (index: number) => Partial<NewAccount>,
): Promise<Array<NewAccount & { id: string }>> {
  const accounts: Array<NewAccount & { id: string }> = [];

  for (let i = 0; i < count; i++) {
    const customProps = accountFactory ? accountFactory(i) : {};
    const account = await createTestAccount(db, userId, {
      is_default: i === 0, // First account is default
      ...customProps,
    });
    accounts.push(account);
  }

  return accounts;
}

/**
 * Create a test transaction with default or custom properties
 * @param db The Kysely database instance
 * @param accountId The account ID to associate the transaction with
 * @param userId The user ID to associate the transaction with
 * @param overrides Optional properties to override defaults
 * @returns The created transaction with ID
 */
export async function createTestTransaction(
  db: Kysely<Database>,
  accountId: string,
  userId: string,
  overrides: Partial<NewTransaction> = {},
): Promise<NewTransaction & { id: string }> {
  const transactionId = uuidv4();
  const timestamp = Date.now();

  const transaction: NewTransaction = {
    id: transactionId,
    account_id: accountId,
    user_id: userId,
    type: TransactionType.DEPOSIT,
    direction: 1,
    amount: '50.00',
    balance_before: '100.00',
    balance_after: '150.00',
    description: `Test transaction ${timestamp}`,
    external_ref: `ext_${timestamp}`,
    created_at: new Date(),
    ...overrides,
  };

  await db
    .insertInto('transactions')
    .values(transaction as any)
    .execute();

  return transaction as NewTransaction & { id: string };
}

/**
 * Create multiple test transactions
 * @param db The Kysely database instance
 * @param accountId The account ID to associate the transactions with
 * @param userId The user ID to associate the transactions with
 * @param count Number of transactions to create
 * @param transactionFactory Optional function to customize each transaction
 * @returns Array of created transactions with IDs
 */
export async function createTestTransactions(
  db: Kysely<Database>,
  accountId: string,
  userId: string,
  count: number,
  transactionFactory?: (index: number) => Partial<NewTransaction>,
): Promise<Array<NewTransaction & { id: string }>> {
  const transactions: Array<NewTransaction & { id: string }> = [];

  for (let i = 0; i < count; i++) {
    const customProps = transactionFactory ? transactionFactory(i) : {};
    const transaction = await createTestTransaction(
      db,
      accountId,
      userId,
      customProps,
    );
    transactions.push(transaction);
  }

  return transactions;
}
