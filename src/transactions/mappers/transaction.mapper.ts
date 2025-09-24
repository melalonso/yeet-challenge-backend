/**
 * Mapper for Transaction entity conversions between database rows and API DTOs
 */

import type { TransactionDto as TransactionDto } from '../dtos/transaction.dto';

import type { TransactionType } from '../enums/transaction-type.enum';
import type { Transaction as DbTransaction } from '../../database/database.types';

export class TransactionMapper {
  /**
   * Convert database Transaction row to API DTO
   */
  static toDto(dbTransaction: DbTransaction): TransactionDto {
    const dto: TransactionDto = {
      id: dbTransaction.id,
      accountId: dbTransaction.account_id,
      userId: dbTransaction.user_id,
      type: dbTransaction.type as TransactionType,
      direction: dbTransaction.direction,
      amount: dbTransaction.amount,
      balanceBefore: dbTransaction.balance_before,
      balanceAfter: dbTransaction.balance_after,
      createdAt: dbTransaction.created_at.toISOString(),
    };

    if (dbTransaction.description) {
      dto.description = dbTransaction.description;
    }

    if (dbTransaction.external_ref) {
      dto.externalRef = dbTransaction.external_ref;
    }

    return dto;
  }

  /**
   * Convert multiple database Transaction rows to API DTOs
   */
  static toDtoList(dbTransactions: DbTransaction[]): TransactionDto[] {
    return dbTransactions.map(TransactionMapper.toDto);
  }
}
