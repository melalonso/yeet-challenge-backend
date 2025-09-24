/**
 * Account status enumeration
 */

export enum AccountStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  CLOSED = 'closed',
}

export const ACCOUNT_STATUS_VALUES = Object.values(AccountStatus);
