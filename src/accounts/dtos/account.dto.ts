/**
 * Pure domain types for Account entity
 */

import { AccountStatus as AccountStatusEnum } from '../enums/account-status.enum';

export type AccountStatus = AccountStatusEnum;

export interface AccountDto {
  id: string;
  userId: string;
  accountName: string;
  accountType: string;
  currency: string;
  balance: string;
  status: AccountStatus;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}
