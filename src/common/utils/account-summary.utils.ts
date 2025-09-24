/**
 * Utility class for account summary operations
 * Centralizes account summary transformation logic
 */

import type { Account } from '../../database/database.types';
import type { AccountSummaryDto } from '../../users/dtos/user-details.dto';
import { DecimalUtils } from './decimal.utils';

export class AccountSummaryUtils {
  /**
   * Transform database accounts to account summary DTOs
   * @param accounts - Array of database account records
   * @returns Array of account summary DTOs
   */
  static toAccountSummaries(accounts: Account[]): AccountSummaryDto[] {
    return accounts.map((account) => ({
      id: account.id,
      currency: account.currency,
      balance: account.balance,
      status: account.status as any, // Type assertion for AccountStatus
      isDefault: account.is_default,
    }));
  }

  /**
   * Find the default account from a list of accounts
   * @param accounts - Array of accounts
   * @returns Default account or null if none found
   */
  static findDefaultAccount(accounts: Account[]): Account | null {
    return accounts.find((account) => account.is_default) || null;
  }

  /**
   * Calculate total balance across multiple accounts
   * @param accounts - Array of accounts
   * @returns Total balance as a string with decimal precision
   */
  static calculateTotalBalance(accounts: Account[]): string {
    const balances = accounts.map(account => account.balance);
    return DecimalUtils.sum(balances);
  }

  /**
   * Group accounts by currency
   * @param accounts - Array of accounts
   * @returns Object with currency as key and accounts array as value
   */
  static groupByCurrency(accounts: Account[]): Record<string, Account[]> {
    return accounts.reduce((groups, account) => {
      const currency = account.currency;
      if (!groups[currency]) {
        groups[currency] = [];
      }
      groups[currency].push(account);
      return groups;
    }, {} as Record<string, Account[]>);
  }
}