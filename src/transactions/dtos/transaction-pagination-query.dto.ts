/**
 * DTO for transaction pagination and filtering queries
 */

import type { PaginationQuery } from '../../common/types/pagination.types';
import type { TransactionType } from '../enums/transaction-type.enum';

export interface TransactionPaginationQueryDto extends PaginationQuery {
  type?: TransactionType;
  fromDate?: string;
  toDate?: string;
}
