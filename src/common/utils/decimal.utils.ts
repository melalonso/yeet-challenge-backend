/**
 * Decimal utility class for precise monetary calculations
 * Uses Decimal.js library to avoid floating-point precision issues
 *
 * Best Practices:
 * - All monetary calculations use Decimal.js for precision
 * - Database stores values as DECIMAL(15,2)
 * - API transport uses strings to avoid JSON floating-point conversion
 * - Internal calculations maintain precision throughout the flow
 */

import Decimal from 'decimal.js';
import { DirectionType } from '../../transactions/enums/direction.enum';

// Note: Using Decimal.js with default configuration for financial precision
// The library provides sufficient precision for monetary calculations

// Type for Decimal instances
type DecimalInstance = InstanceType<typeof Decimal>;

export class DecimalUtils {
  /**
   * Create a Decimal from a string value
   * @param value - Monetary value as string (e.g., "123.45")
   * @returns Decimal instance
   * @throws Error if the value is not a valid decimal
   */
  static fromString(value: string): DecimalInstance {
    try {
      const decimal = new Decimal(value);
      if (!decimal.isFinite()) {
        throw new Error(`Invalid decimal value: ${value}`);
      }
      return decimal;
    } catch (error) {
      throw new Error(`Invalid decimal value: ${value}`);
    }
  }

  /**
   * Convert a Decimal to a database-safe string with 2 decimal places
   * @param decimal - Decimal instance
   * @returns Formatted string (e.g., "123.45")
   */
  static toFixedString(decimal: DecimalInstance): string {
    return decimal.toFixed(2);
  }

  /**
   * Calculate new balance after a transaction with precise decimal arithmetic
   * @param currentBalanceStr - Current account balance as string
   * @param amountStr - Transaction amount as string
   * @param direction - Transaction direction (-1 for debit, +1 for credit)
   * @returns New balance as string
   */
  static calculateNewBalance(
    currentBalanceStr: string,
    amountStr: string,
    direction: DirectionType,
  ): string {
    const currentBalance = this.fromString(currentBalanceStr);
    const amount = this.fromString(amountStr);

    this.validatePositiveAmount(amount);

    // Precise decimal arithmetic: balance + (direction * amount)
    const directionDecimal = new Decimal(direction);
    const newBalance = currentBalance.plus(directionDecimal.times(amount));

    return this.toFixedString(newBalance);
  }

  /**
   * Check if a balance is sufficient for a debit transaction
   * @param currentBalanceStr - Current account balance as string
   * @param amountStr - Transaction amount as string
   * @returns True if balance is sufficient, false otherwise
   */
  static hasSufficientBalance(
    currentBalanceStr: string,
    amountStr: string,
  ): boolean {
    const currentBalance = this.fromString(currentBalanceStr);
    const amount = this.fromString(amountStr);

    return currentBalance.greaterThanOrEqualTo(amount);
  }

  /**
   * Add two monetary amounts with precision
   * @param amount1Str - First amount as string
   * @param amount2Str - Second amount as string
   * @returns Sum as string
   */
  static add(amount1Str: string, amount2Str: string): string {
    const amount1 = this.fromString(amount1Str);
    const amount2 = this.fromString(amount2Str);

    return this.toFixedString(amount1.plus(amount2));
  }

  /**
   * Subtract two monetary amounts with precision
   * @param amount1Str - First amount as string
   * @param amount2Str - Second amount as string
   * @returns Difference as string
   */
  static subtract(amount1Str: string, amount2Str: string): string {
    const amount1 = this.fromString(amount1Str);
    const amount2 = this.fromString(amount2Str);

    return this.toFixedString(amount1.minus(amount2));
  }

  /**
   * Multiply a monetary amount by a factor
   * @param amountStr - Amount as string
   * @param factor - Multiplication factor
   * @returns Product as string
   */
  static multiply(amountStr: string, factor: number): string {
    const amount = this.fromString(amountStr);
    const factorDecimal = new Decimal(factor);

    return this.toFixedString(amount.times(factorDecimal));
  }

  /**
   * Compare two monetary amounts
   * @param amount1Str - First amount as string
   * @param amount2Str - Second amount as string
   * @returns -1 if amount1 < amount2, 0 if equal, 1 if amount1 > amount2
   */
  static compare(amount1Str: string, amount2Str: string): number {
    const amount1 = this.fromString(amount1Str);
    const amount2 = this.fromString(amount2Str);

    return amount1.comparedTo(amount2);
  }

  /**
   * Check if an amount is zero
   * @param amountStr - Amount as string
   * @returns True if amount is zero
   */
  static isZero(amountStr: string): boolean {
    const amount = this.fromString(amountStr);
    return amount.isZero();
  }

  /**
   * Check if an amount is positive
   * @param amountStr - Amount as string
   * @returns True if amount is positive
   */
  static isPositive(amountStr: string): boolean {
    const amount = this.fromString(amountStr);
    return amount.gt(0);
  }

  /**
   * Check if an amount is negative
   * @param amountStr - Amount as string
   * @returns True if amount is negative
   */
  static isNegative(amountStr: string): boolean {
    const amount = this.fromString(amountStr);
    return amount.isNegative();
  }

  /**
   * Get the absolute value of an amount
   * @param amountStr - Amount as string
   * @returns Absolute value as string
   */
  static abs(amountStr: string): string {
    const amount = this.fromString(amountStr);
    return this.toFixedString(amount.abs());
  }

  /**
   * Calculate sum of multiple monetary amounts
   * @param amounts - Array of amount strings
   * @returns Sum as string
   */
  static sum(amounts: string[]): string {
    let total = new Decimal(0);

    for (const amountStr of amounts) {
      const amount = this.fromString(amountStr);
      total = total.plus(amount);
    }

    return this.toFixedString(total);
  }

  /**
   * Validate that an amount is positive
   * @param amount - Decimal amount
   * @throws Error if amount is not positive
   */
  private static validatePositiveAmount(amount: DecimalInstance): void {
    if (!amount.gt(0)) {
      throw new Error(
        `Transaction amount must be positive, got: ${amount.toString()}`,
      );
    }
  }

  /**
   * Validate that a balance is non-negative
   * @param balanceStr - Balance as string
   * @throws Error if balance is negative
   */
  static validateNonNegativeBalance(balanceStr: string): void {
    const balance = this.fromString(balanceStr);
    if (balance.isNegative()) {
      throw new Error(`Balance cannot be negative, got: ${balanceStr}`);
    }
  }

  /**
   * Round an amount to the nearest cent (2 decimal places)
   * @param amountStr - Amount as string
   * @returns Rounded amount as string
   */
  static roundToCents(amountStr: string): string {
    const amount = this.fromString(amountStr);
    return this.toFixedString(amount);
  }

  // Legacy compatibility methods for pagination (non-monetary calculations)

  /**
   * Calculate pagination pages
   * @param total - Total number of items
   * @param limit - Items per page
   * @returns Number of pages
   */
  static calculatePages(total: number, limit: number): number {
    if (limit <= 0) {
      throw new Error('Page limit must be greater than 0');
    }
    return Math.ceil(total / limit);
  }

  /**
   * Calculate pagination offset
   * @param page - Current page (1-based)
   * @param limit - Items per page
   * @returns Offset for database query
   */
  static calculateOffset(page: number, limit: number): number {
    if (page < 1) {
      throw new Error('Page number must be greater than 0');
    }
    if (limit <= 0) {
      throw new Error('Page limit must be greater than 0');
    }
    return (page - 1) * limit;
  }
}
