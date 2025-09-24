/**
 * Math utility class for common mathematical operations
 * Centralizes calculations and provides type-safe methods
 */

import { DirectionType } from '../../transactions/enums/direction.enum';

export class MathUtils {
  /**
   * Safely parse a currency string to a number
   * @param value - Currency string (e.g., "100.50")
   * @returns Parsed number value
   * @throws Error if the value is not a valid number
   */
  static parseCurrency(value: string): number {
    const parsed = parseFloat(value);
    if (isNaN(parsed)) {
      throw new Error(`Invalid currency value: ${value}`);
    }
    return parsed;
  }

  /**
   * Calculate new balance after a transaction
   * @param currentBalance - Current account balance
   * @param amount - Transaction amount (positive number)
   * @param direction - Transaction direction (-1 for debit, +1 for credit)
   * @returns New balance after transaction
   */
  static calculateNewBalance(
    currentBalance: number,
    amount: number,
    direction: DirectionType,
  ): number {
    if (amount < 0) {
      throw new Error('Transaction amount must be positive');
    }

    return currentBalance + direction * amount;
  }

  /**
   * Calculate new balance after a transaction using string inputs
   * @param currentBalanceStr - Current account balance as string
   * @param amountStr - Transaction amount as string
   * @param direction - Transaction direction (-1 for debit, +1 for credit)
   * @returns New balance after transaction
   */
  static calculateNewBalanceFromStrings(
    currentBalanceStr: string,
    amountStr: string,
    direction: DirectionType,
  ): number {
    const currentBalance = this.parseCurrency(currentBalanceStr);
    const amount = this.parseCurrency(amountStr);

    return this.calculateNewBalance(currentBalance, amount, direction);
  }

  /**
   * Format a number as a currency string with 2 decimal places
   * @param value - Numeric value
   * @returns Formatted currency string (e.g., "100.50")
   */
  static formatCurrency(value: number): string {
    return value.toFixed(2);
  }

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

  /**
   * Check if a balance is sufficient for a debit transaction
   * @param currentBalance - Current account balance
   * @param amount - Transaction amount
   * @returns True if balance is sufficient, false otherwise
   */
  static hasSufficientBalance(currentBalance: number, amount: number): boolean {
    return currentBalance >= amount;
  }

  /**
   * Validate that a number is positive
   * @param value - Number to validate
   * @param fieldName - Name of the field being validated (for error messages)
   * @throws Error if the value is not positive
   */
  static validatePositive(value: number, fieldName: string): void {
    if (value <= 0) {
      throw new Error(`${fieldName} must be greater than zero`);
    }
  }

  /**
   * Validate that a number is non-negative
   * @param value - Number to validate
   * @param fieldName - Name of the field being validated (for error messages)
   * @throws Error if the value is negative
   */
  static validateNonNegative(value: number, fieldName: string): void {
    if (value < 0) {
      throw new Error(`${fieldName} must not be negative`);
    }
  }
}
