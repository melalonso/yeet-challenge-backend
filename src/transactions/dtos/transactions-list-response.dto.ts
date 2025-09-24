/**
 * DTO for transactions list API response
 */

import type { TransactionDto } from './transaction.dto';
import type { PaginatedResponse } from '../../common/types/pagination.types';

export interface TransactionsListResponseDto
  extends PaginatedResponse<TransactionDto> {}
