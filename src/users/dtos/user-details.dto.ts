/**
 * DTO for user details response including accounts and recent transactions
 */

import type { TransactionDto } from '../../transactions/dtos/transaction.dto';
import type { AccountStatus } from '../../accounts/enums/account-status.enum';

export interface AccountSummaryDto {
  id: string;
  currency: string;
  balance: string;
  status: AccountStatus;
  isDefault: boolean;
}

export interface UserDetailsDto {
  userId: string;
  accounts: AccountSummaryDto[];
  recentTransactions: TransactionDto[];
}
