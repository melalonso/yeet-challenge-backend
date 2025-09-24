/**
 * DTO for creating a new transaction
 */

import type { TransactionType } from '../enums/transaction-type.enum';

export interface CreateTransactionRequestDto {
  accountId: string;
  type: TransactionType;
  amount: string;
  description?: string;
  externalRef?: string;
}
