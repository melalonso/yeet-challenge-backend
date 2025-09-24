import { DirectionType } from '../../transactions/enums/direction.enum';
import { DEBIT_TRANSACTION_TYPES, TransactionType } from '../../transactions/enums/transaction-type.enum';

export class TransactionUtils {
  /**
   * Determine transaction direction based on transaction type
   * @param transactionType - The type of transaction
   * @returns Direction type (positive or negative)
   */
  static getTransactionDirection(transactionType: TransactionType): DirectionType {
    if (DEBIT_TRANSACTION_TYPES.includes(transactionType as any)) {
      return DirectionType.NEGATIVE;
    }
    return DirectionType.POSITIVE;
  }

  /**
   * Check if two transaction requests are identical (for idempotency)
   * @param existing - Existing transaction data
   * @param request - New transaction request
   * @returns True if requests are identical
   */
  static areTransactionRequestsIdentical(
    existing: {
      account_id: string;
      type: string;
      amount: string;
      description: string | null;
      external_ref: string | null;
    },
    request: {
      accountId: string;
      type: TransactionType;
      amount: string;
      description?: string;
      externalRef?: string;
    },
  ): boolean {
    return (
      existing.account_id === request.accountId &&
      existing.type === request.type &&
      existing.amount === request.amount &&
      existing.description === (request.description || null) &&
      existing.external_ref === (request.externalRef || null)
    );
  }

  /**
   * Build date filter for end of day
   * @param date - The date to set to end of day
   * @returns Date set to 23:59:59.999
   */
  static setEndOfDay(date: Date): Date {
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    return endOfDay;
  }

  /**
   * Validate that account is active for transactions
   * @param accountStatus - The account status
   * @returns True if account can process transactions
   */
  static isAccountActiveForTransactions(accountStatus: string): boolean {
    return accountStatus === 'active';
  }
}