/**
 * Pure domain types for Transaction entity
 */

import { DirectionType } from '../enums/direction.enum';
import { TransactionType } from '../enums/transaction-type.enum';

export interface TransactionDto {
  id: string;
  accountId: string;
  userId: string;
  type: TransactionType;
  direction: DirectionType;
  amount: string;
  balanceBefore: string;
  balanceAfter: string;
  description?: string;
  externalRef?: string;
  createdAt: string;
}
