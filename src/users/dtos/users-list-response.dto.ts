/**
 * DTO for users list API response
 */

import type { UserDto } from './user.dto';
import type { PaginatedResponse } from '../../common/types/pagination.types';

export interface UsersListResponseDto extends PaginatedResponse<UserDto> {}
