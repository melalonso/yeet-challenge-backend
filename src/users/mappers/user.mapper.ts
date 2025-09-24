/**
 * Mapper for User entity conversions between database rows and API DTOs
 */

import type { UserDto as UserDto, UserStatus } from '../dtos/user.dto';
import type { User as DbUser } from '../../database/database.types';

export class UserMapper {
  /**
   * Convert database User row to API DTO
   */
  static toDto(dbUser: DbUser): UserDto {
    return {
      id: dbUser.id,
      username: dbUser.username,
      email: dbUser.email,
      status: dbUser.status as UserStatus,
      totalBalance: dbUser.total_balance,
      createdAt: dbUser.created_at.toISOString(),
      updatedAt: dbUser.updated_at.toISOString(),
    };
  }

  /**
   * Convert multiple database User rows to API DTOs
   */
  static toDtoList(dbUsers: DbUser[]): UserDto[] {
    return dbUsers.map(UserMapper.toDto);
  }
}
