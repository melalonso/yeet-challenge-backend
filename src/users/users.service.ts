import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { UsersRepository } from './repositories/users.repository';
import type { UserDto } from './dtos/user.dto';
import type { UserPaginationQueryDto } from './dtos/user-pagination-query.dto';
import type { UsersListResponseDto } from './dtos/users-list-response.dto';
import type { UserDetailsDto } from './dtos/user-details.dto';
import type { CreateUserRequestDto } from './dtos/create-user-request.dto';
import { UserMapper } from './mappers/user.mapper';
import { TransactionMapper } from '../transactions/mappers/transaction.mapper';
import { ErrorCodes } from '../common/constants/error-codes';
import { DEFAULT_USER_DETAILS_TRANSACTION_LIMIT } from '../shared/constants/default-values';
import { UserStatus } from './enums/user-status.enum';
import { DecimalUtils } from '../common/utils/decimal.utils';
import { SortUtils } from '../common/utils/sort.utils';
import { AccountSummaryUtils } from '../common/utils/account-summary.utils';
import type { UserPaginationOptions } from './interfaces/users-repository.interface';
import { SortOrder } from '@/shared/enums/sort-order.enum';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async getUsers(query: UserPaginationQueryDto): Promise<UsersListResponseDto> {
    const paginationOptions = this.preparePaginationOptions(query);

    const [users, total] = await Promise.all([
      this.usersRepository.findUsersWithPagination(paginationOptions),
      this.usersRepository.countUsers(),
    ]);

    const pages = DecimalUtils.calculatePages(total, query.limit);

    return {
      data: UserMapper.toDtoList(users),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages,
      },
    };
  }

  async getUserById(id: string): Promise<UserDto | null> {
    const user = await this.usersRepository.findUserById(id);

    if (!user) {
      return null;
    }

    return UserMapper.toDto(user);
  }

  async getUserDetails(userId: string): Promise<UserDetailsDto> {
    await this.checkIfUserExists(userId);

    const userDetailsData = await this.usersRepository.findUserDetailsData(
      userId,
      DEFAULT_USER_DETAILS_TRANSACTION_LIMIT,
    );

    const accountSummaries = AccountSummaryUtils.toAccountSummaries(
      userDetailsData.accounts,
    );

    return {
      userId,
      accounts: accountSummaries,
      recentTransactions: TransactionMapper.toDtoList(
        userDetailsData.recentTransactions,
      ),
    };
  }

  async createUser(createUserDto: CreateUserRequestDto): Promise<UserDto> {
    const { username, email, status = UserStatus.ACTIVE } = createUserDto;

    await this.checkForDuplicateUser(username, email);

    const newUser = await this.usersRepository.createUser({
      username,
      email,
      status,
    });

    return UserMapper.toDto(newUser);
  }

  private preparePaginationOptions(
    query: UserPaginationQueryDto,
  ): UserPaginationOptions {
    const sortField = SortUtils.getUserSortField(query.sort);
    const offset = DecimalUtils.calculateOffset(query.page, query.limit);

    return {
      page: query.page,
      limit: query.limit,
      offset,
      sortField,
      sortOrder: (query.order || 'asc') as SortOrder,
    };
  }

  private async checkIfUserExists(userId: string): Promise<void> {
    const user = await this.usersRepository.findUserById(userId);
    if (!user) {
      throw new NotFoundException({
        error: {
          code: ErrorCodes.USER_NOT_FOUND,
          message: `User with ID ${userId} not found`,
        },
      });
    }
  }

  private async checkForDuplicateUser(
    username: string,
    email: string,
  ): Promise<void> {
    const existingUser = await this.usersRepository.findUserByUsernameOrEmail(
      username,
      email,
    );

    if (existingUser) {
      const conflictField =
        existingUser.username === username ? 'username' : 'email';
      throw new ConflictException({
        error: {
          code: ErrorCodes.VALIDATION_ERROR,
          message: `User with this ${conflictField} already exists`,
        },
      });
    }
  }
}
