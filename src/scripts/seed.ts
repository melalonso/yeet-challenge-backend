import { Pool } from 'pg';
import { Kysely, PostgresDialect } from 'kysely';
import { Database } from '../database/database.types';
import { v4 as uuidv4 } from 'uuid';
import { getDatabaseConfig } from '../shared/constants/database.constants';
import { DirectionType } from '@/transactions/enums/direction.enum';
import {
  DEBIT_TRANSACTION_TYPES,
  TRANSACTION_TYPE_VALUES,
  TransactionType,
} from '../transactions/enums/transaction-type.enum';
import { AccountStatus } from '@/accounts/enums/account-status.enum';
import { UserStatus } from '@/users/enums/user-status.enum';

const pool = new Pool(getDatabaseConfig());

const db = new Kysely<Database>({
  dialect: new PostgresDialect({ pool }),
});

interface SeedUser {
  id: string;
  username: string;
  email: string;
  status: UserStatus;
  total_balance: string;
  created_at: Date;
  updated_at: Date;
}

interface SeedAccount {
  id: string;
  user_id: string;
  account_name: string;
  account_type: string;
  currency: string;
  balance: string;
  status: AccountStatus;
  is_default: boolean;
  created_at: Date;
  updated_at: Date;
}

interface SeedTransaction {
  id: string;
  account_id: string;
  user_id: string;
  type: TransactionType;
  direction: DirectionType;
  amount: string;
  balance_before: string;
  balance_after: string;
  description: string | null;
  external_ref: string | null;
  created_at: Date;
}

async function generateSeedData() {
  const users: SeedUser[] = [];
  const accounts: SeedAccount[] = [];
  const transactions: SeedTransaction[] = [];

  // Generate 150 users
  for (let i = 1; i <= 150; i++) {
    const userId = uuidv4();
    const status =
      Math.random() < 0.9
        ? UserStatus.ACTIVE
        : Math.random() < 0.5
          ? UserStatus.SUSPENDED
          : UserStatus.INACTIVE;

    const createdAt = new Date(
      Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000,
    ); // Random date within last year
    const updatedAt = new Date(
      createdAt.getTime() + Math.random() * (Date.now() - createdAt.getTime()),
    ); // Updated sometime after creation

    users.push({
      id: userId,
      username: `player${i.toString().padStart(3, '0')}`,
      email: `player${i}@yeetcasino.com`,
      status,
      total_balance: '0.00', // Will be calculated later based on accounts
      created_at: createdAt,
      updated_at: updatedAt,
    });

    // Generate 1-3 accounts per user
    const numAccounts = Math.floor(Math.random() * 3) + 1;

    for (let j = 0; j < numAccounts; j++) {
      const accountId = uuidv4();
      const accountTypes = ['main', 'bonus', 'promotional'];
      const currencies = ['USD', 'EUR', 'GBP'];
      const accountType = accountTypes[j % accountTypes.length];
      const currency =
        currencies[Math.floor(Math.random() * currencies.length)];

      // Skip if this combination already exists for this user
      const existingCombo = accounts.find(
        (a) =>
          a.user_id === userId &&
          a.account_type === accountType &&
          a.currency === currency,
      );
      if (existingCombo) continue;

      const balance = (Math.random() * 10000).toFixed(2);
      const accountStatus =
        Math.random() < 0.95 ? AccountStatus.ACTIVE : AccountStatus.SUSPENDED;
      const isDefault = j === 0; // First account is default
      const accountCreatedAt = new Date(
        createdAt.getTime() + Math.random() * 24 * 60 * 60 * 1000,
      ); // Created shortly after user
      const accountUpdatedAt = new Date(
        accountCreatedAt.getTime() +
          Math.random() * (Date.now() - accountCreatedAt.getTime()),
      );

      accounts.push({
        id: accountId,
        user_id: userId,
        account_name: `${accountType.charAt(0).toUpperCase() + accountType.slice(1)} ${currency} Wallet`,
        account_type: accountType,
        currency,
        balance,
        status: accountStatus,
        is_default: isDefault,
        created_at: accountCreatedAt,
        updated_at: accountUpdatedAt,
      });

      // Generate transactions for this account
      if (parseFloat(balance) > 0) {
        const numTransactions = Math.floor(Math.random() * 10) + 1;
        let currentBalance = 0;

        for (let k = 0; k < numTransactions; k++) {
          const transactionTypes: SeedTransaction['type'][] =
            TRANSACTION_TYPE_VALUES;
          const type =
            transactionTypes[
              Math.floor(Math.random() * transactionTypes.length)
            ];
          const amount = (Math.random() * 500 + 10).toFixed(2);

          // Determine direction: positive (1) or negative (-1)
          let direction: DirectionType;
          if (DEBIT_TRANSACTION_TYPES.includes(type as any)) {
            direction = -1;
          } else {
            direction = 1;
          }

          let newBalance: number;
          if (direction === -1) {
            newBalance = Math.max(0, currentBalance - parseFloat(amount));
          } else {
            newBalance = currentBalance + parseFloat(amount);
          }

          // Generate external reference for some transactions
          const externalRef =
            Math.random() < 0.3 ? `EXT-${uuidv4().substring(0, 8)}` : null;

          const transactionCreatedAt = new Date(
            accountCreatedAt.getTime() +
              Math.random() * (Date.now() - accountCreatedAt.getTime()),
          );

          transactions.push({
            id: uuidv4(),
            account_id: accountId,
            user_id: userId,
            type,
            direction,
            amount,
            balance_before: currentBalance.toFixed(2),
            balance_after: newBalance.toFixed(2),
            description: getTransactionDescription(type),
            external_ref: externalRef,
            created_at: transactionCreatedAt,
          });

          currentBalance = newBalance;
        }

        // Update account balance to match final transaction balance
        const accountIndex = accounts.findIndex((a) => a.id === accountId);
        if (accountIndex >= 0) {
          accounts[accountIndex].balance = currentBalance.toFixed(2);
        }
      }
    }
  }

  // Calculate total balances for users
  users.forEach((user) => {
    const userAccounts = accounts.filter((acc) => acc.user_id === user.id);
    const totalBalance = userAccounts.reduce(
      (sum, acc) => sum + parseFloat(acc.balance),
      0,
    );
    user.total_balance = totalBalance.toFixed(2);
  });

  return { users, accounts, transactions };
}

function getTransactionDescription(type: string): string {
  const descriptions: Record<string, string[]> = {
    deposit: [
      'Bank transfer deposit',
      'Credit card deposit',
      'Cryptocurrency deposit',
      'E-wallet deposit',
    ],
    withdrawal: [
      'Withdrawal to bank',
      'Cryptocurrency withdrawal',
      'E-wallet withdrawal',
      'Check withdrawal',
    ],
    wager: [
      'Slot machine bet',
      'Blackjack wager',
      'Poker game bet',
      'Sports bet',
      'Roulette bet',
    ],
    payout: [
      'Slot machine win',
      'Blackjack win',
      'Poker tournament prize',
      'Sports bet win',
      'Jackpot payout',
    ],
    bonus: [
      'Welcome bonus',
      'Reload bonus',
      'Cashback bonus',
      'Free spins bonus',
      'Loyalty bonus',
    ],
    adjustment: [
      'Balance correction',
      'Manual adjustment',
      'System correction',
      'Compensation',
      'Error correction',
    ],
    refund: [
      'Bet refund',
      'Cancelled transaction refund',
      'Technical issue refund',
      'Promotional refund',
    ],
    fee: [
      'Withdrawal fee',
      'Processing fee',
      'Currency conversion fee',
      'Administrative fee',
    ],
    transfer: [
      'Account transfer',
      'Internal transfer',
      'Bonus to main transfer',
      'Cross-currency transfer',
    ],
  };

  const options = descriptions[type] || ['Transaction'];
  return options[Math.floor(Math.random() * options.length)];
}

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await db.deleteFrom('transactions').execute();
    await db.deleteFrom('accounts').execute();
    await db.deleteFrom('users').execute();

    // Generate seed data
    console.log('📊 Generating seed data...');
    const { users, accounts, transactions } = await generateSeedData();

    // Insert users
    console.log(`👥 Inserting ${users.length} users...`);
    await db.insertInto('users').values(users).execute();

    // Insert accounts
    console.log(`💰 Inserting ${accounts.length} accounts...`);
    await db.insertInto('accounts').values(accounts).execute();

    // Insert transactions in batches
    console.log(`💸 Inserting ${transactions.length} transactions...`);
    const batchSize = 100;
    for (let i = 0; i < transactions.length; i += batchSize) {
      const batch = transactions.slice(i, i + batchSize);
      await db.insertInto('transactions').values(batch).execute();
    }

    console.log('✅ Database seeding completed successfully!');
    console.log(`📈 Summary:`);
    console.log(`   Users: ${users.length}`);
    console.log(`   Accounts: ${accounts.length}`);
    console.log(`   Transactions: ${transactions.length}`);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await db.destroy();
  }
}

// Run if called directly
if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

export { seedDatabase };
