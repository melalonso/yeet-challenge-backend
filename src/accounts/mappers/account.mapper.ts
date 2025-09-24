/**
 * Mapper for Account entity conversions between database rows and API DTOs
 */

import type {
  AccountDto as AccountDto,
  AccountStatus,
} from '../dtos/account.dto';
import type { Account as DbAccount } from '../../database/database.types';

export class AccountMapper {
  /**
   * Convert database Account row to API DTO
   */
  static toDto(dbAccount: DbAccount): AccountDto {
    return {
      id: dbAccount.id,
      userId: dbAccount.user_id,
      accountName: dbAccount.account_name,
      accountType: dbAccount.account_type,
      currency: dbAccount.currency,
      balance: dbAccount.balance,
      status: dbAccount.status as AccountStatus,
      isDefault: dbAccount.is_default,
      createdAt: dbAccount.created_at.toISOString(),
      updatedAt: dbAccount.updated_at.toISOString(),
    };
  }

  /**
   * Convert multiple database Account rows to API DTOs
   */
  static toDtoList(dbAccounts: DbAccount[]): AccountDto[] {
    return dbAccounts.map(AccountMapper.toDto);
  }
}
