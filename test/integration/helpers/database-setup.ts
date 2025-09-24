import { Kysely, sql } from 'kysely';
import type { Database } from '../../../src/database/database.types';

/**
 * Initialize the test database schema with all required tables and constraints
 * @param db The Kysely database instance
 */
export async function initializeDatabase(db: Kysely<Database>): Promise<void> {
  // Create users table
  await db.schema
    .createTable('users')
    .ifNotExists()
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('username', 'varchar(50)', (col) => col.notNull().unique())
    .addColumn('email', 'varchar(100)', (col) => col.notNull().unique())
    .addColumn('status', 'varchar(20)', (col) =>
      col.notNull().defaultTo('active'),
    )
    .addColumn('total_balance', 'numeric', (col) =>
      col.notNull().defaultTo('0.0'),
    )
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  // Create accounts table
  await db.schema
    .createTable('accounts')
    .ifNotExists()
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('user_id', 'uuid', (col) => col.notNull())
    .addColumn('account_name', 'varchar(100)', (col) => col.notNull())
    .addColumn('account_type', 'varchar(20)', (col) => col.notNull())
    .addColumn('currency', 'varchar(3)', (col) => col.notNull())
    .addColumn('balance', 'numeric', (col) => col.notNull().defaultTo('0.0'))
    .addColumn('status', 'varchar(20)', (col) =>
      col.notNull().defaultTo('active'),
    )
    .addColumn('is_default', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .addColumn('updated_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  // Create transactions table
  await db.schema
    .createTable('transactions')
    .ifNotExists()
    .addColumn('id', 'uuid', (col) => col.primaryKey())
    .addColumn('account_id', 'uuid', (col) => col.notNull())
    .addColumn('user_id', 'uuid', (col) => col.notNull())
    .addColumn('type', 'varchar(20)', (col) => col.notNull())
    .addColumn('direction', 'smallint', (col) => col.notNull())
    .addColumn('amount', 'numeric', (col) => col.notNull())
    .addColumn('balance_before', 'numeric', (col) => col.notNull())
    .addColumn('balance_after', 'numeric', (col) => col.notNull())
    .addColumn('description', 'text')
    .addColumn('external_ref', 'varchar(100)')
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`),
    )
    .execute();

  // Add foreign key constraints
  await db.schema
    .alterTable('accounts')
    .addForeignKeyConstraint('fk_accounts_user_id', ['user_id'], 'users', [
      'id',
    ])
    .execute();

  await db.schema
    .alterTable('transactions')
    .addForeignKeyConstraint(
      'fk_transactions_account_id',
      ['account_id'],
      'accounts',
      ['id'],
    )
    .execute();

  await db.schema
    .alterTable('transactions')
    .addForeignKeyConstraint('fk_transactions_user_id', ['user_id'], 'users', [
      'id',
    ])
    .execute();
}

/**
 * Clean all test data from the database in FK-safe order
 * @param db The Kysely database instance
 */
export async function cleanDatabase(db: Kysely<Database>): Promise<void> {
  // Clean tables in FK-safe order (children first)
  await db.deleteFrom('transactions').execute();
  await db.deleteFrom('accounts').execute();
  await db.deleteFrom('users').execute();
}
