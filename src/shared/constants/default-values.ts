/**
 * Default values for API parameters and common operations
 */

import { SortOrder } from '../enums/sort-order.enum';

// Pagination defaults
export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 10;
export const DEFAULT_USER_LIST_LIMIT = 20;
export const DEFAULT_TRANSACTION_LIST_LIMIT = 50;
export const DEFAULT_USER_DETAILS_TRANSACTION_LIMIT = parseInt(
  process.env.USER_DETAILS_TRANSACTION_LIMIT || '20',
  10,
);
export const MAX_LIMIT = 100;

// Default sort parameters
export const DEFAULT_USER_SORT = 'username';
export const DEFAULT_SORT_ORDER = SortOrder.ASC;

// Common messages
export const VALIDATION_MESSAGES = {
  invalidUuid: 'Invalid UUID format',
  invalidTransactionUuid: 'Invalid transaction ID UUID format',
  invalidAccountUuid: 'Invalid account ID UUID format',
} as const;
