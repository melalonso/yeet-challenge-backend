/**
 * DTO for accounts list API response
 */

import type { AccountDto } from './account.dto';

export interface AccountsListResponseDto {
  data: AccountDto[];
}
