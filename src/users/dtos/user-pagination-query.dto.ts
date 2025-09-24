/**
 * DTO for user pagination and filtering queries
 */

import type { PaginationQuery } from '../../common/types/pagination.types';
import type { SortableUserFields, SortOrder } from './user.dto';

export interface UserPaginationQueryDto extends PaginationQuery {
  sort: SortableUserFields;
  order?: SortOrder;
}
