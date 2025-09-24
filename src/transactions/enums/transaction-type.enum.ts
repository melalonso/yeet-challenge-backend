/**
 * Transaction type enumeration
 */

export enum TransactionType {
  DEPOSIT = 'deposit',
  WITHDRAWAL = 'withdrawal',
  WAGER = 'wager',
  PAYOUT = 'payout',
  BONUS = 'bonus',
  ADJUSTMENT = 'adjustment',
  REFUND = 'refund',
  FEE = 'fee',
  TRANSFER = 'transfer',
}

export const TRANSACTION_TYPE_VALUES = Object.values(TransactionType);

/**
 * Transaction types that result in money leaving the account (debit transactions)
 * These transactions have a negative direction (-1)
 */
export const DEBIT_TRANSACTION_TYPES = [
  TransactionType.WITHDRAWAL,
  TransactionType.WAGER,
  TransactionType.FEE,
] as const;

/**
 * Transaction types that result in money entering the account (credit transactions)
 * These transactions have a positive direction (+1)
 */
export const CREDIT_TRANSACTION_TYPES = [
  TransactionType.DEPOSIT,
  TransactionType.PAYOUT,
  TransactionType.BONUS,
  TransactionType.ADJUSTMENT,
  TransactionType.REFUND,
  TransactionType.TRANSFER,
] as const;
