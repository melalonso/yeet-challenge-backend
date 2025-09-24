import { AccountStatus } from '@/accounts/enums/account-status.enum';
import { DirectionType } from '@/transactions/enums/direction.enum';
import { TransactionType } from '@/transactions/enums/transaction-type.enum';
import { UserStatus } from '@/users/enums/user-status.enum';
import { Generated, Insertable, Selectable, Updateable } from 'kysely';

export interface Database {
  users: UsersTable;
  accounts: AccountsTable;
  transactions: TransactionsTable;
}

export interface UsersTable {
  id: Generated<string>;
  username: string;
  email: string;
  status: UserStatus;
  total_balance: Generated<string>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface AccountsTable {
  id: Generated<string>;
  user_id: string;
  account_name: string;
  account_type: string;
  currency: string;
  balance: Generated<string>;
  status: AccountStatus;
  is_default: Generated<boolean>;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface TransactionsTable {
  id: Generated<string>;
  account_id: string;
  user_id: string;
  type: TransactionType;
  direction: DirectionType;
  amount: string;
  balance_before: string;
  balance_after: string;
  description: string | null;
  external_ref: string | null;
  created_at: Generated<Date>;
}

export type User = Selectable<UsersTable>;
export type NewUser = Insertable<UsersTable>;
export type UserUpdate = Updateable<UsersTable>;

export type Account = Selectable<AccountsTable>;
export type NewAccount = Insertable<AccountsTable>;
export type AccountUpdate = Updateable<AccountsTable>;

export type Transaction = Selectable<TransactionsTable>;
export type NewTransaction = Insertable<TransactionsTable>;
export type TransactionUpdate = Updateable<TransactionsTable>;

