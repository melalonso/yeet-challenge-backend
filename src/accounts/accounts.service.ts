import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { AccountsRepository } from './repositories/accounts.repository';
import type { AccountDto } from './dtos/account.dto';
import type { CreateAccountRequestDto } from './dtos/create-account-request.dto';
import type { AccountsListResponseDto } from './dtos/accounts-list-response.dto';
import type { AccountPaginationQueryDto } from './dtos/account-pagination-query.dto';
import { ErrorCodes } from '../common/constants/error-codes';
import { AccountMapper } from './mappers/account.mapper';
import {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
} from '../shared/constants/default-values';
import type { PaginationOptions } from './interfaces/accounts-repository.interface';

@Injectable()
export class AccountsService {
  constructor(private readonly accountsRepository: AccountsRepository) {}

  async createAccount(
    userId: string,
    request: CreateAccountRequestDto,
  ): Promise<AccountDto> {
    await this.checkIfUserExists(userId);
    await this.checkForDuplicateAccount(userId, request);

    // Determine if this should be the default account
    const userAccountsCount =
      await this.accountsRepository.countUserAccounts(userId);
    const isDefault = userAccountsCount === 0;

    // Create account
    try {
      const newAccount = await this.accountsRepository.createAccount({
        userId,
        accountName: request.accountName,
        accountType: request.accountType,
        currency: request.currency,
        isDefault,
      });

      return AccountMapper.toDto(newAccount);
    } catch (error) {
      // Handle repository errors
      if (
        error instanceof Error &&
        error.message.includes('User with ID') &&
        error.message.includes('not found')
      ) {
        throw new NotFoundException({
          error: {
            code: ErrorCodes.USER_NOT_FOUND,
            message: `User with ID ${userId} not found`,
          },
        });
      }
      // Re-throw other errors
      throw error;
    }
  }

  async getAccountsByUserId(
    userId: string,
    pagination?: AccountPaginationQueryDto,
  ): Promise<AccountsListResponseDto> {
    await this.checkIfUserExists(userId);

    const paginationOptions = this.preparePaginationOptions(pagination);
    const accounts = await this.accountsRepository.findAccountsByUserId(
      userId,
      paginationOptions,
    );

    return {
      data: AccountMapper.toDtoList(accounts),
    };
  }

  async getAccountById(accountId: string): Promise<AccountDto | null> {
    const account = await this.accountsRepository.findAccountById(accountId);

    if (!account) {
      return null;
    }

    return AccountMapper.toDto(account);
  }

  private preparePaginationOptions(
    pagination?: AccountPaginationQueryDto,
  ): PaginationOptions {
    const page = pagination?.page || DEFAULT_PAGE;
    const limit = pagination?.limit || DEFAULT_LIMIT;
    const offset = (page - 1) * limit;

    return { page, limit, offset };
  }

  private async checkIfUserExists(userId: string) {
    const user = await this.accountsRepository.findUserById(userId);
    if (!user) {
      throw new NotFoundException({
        error: {
          code: ErrorCodes.USER_NOT_FOUND,
          message: `User with ID ${userId} not found`,
        },
      });
    }
  }

  private async checkForDuplicateAccount(
    userId: string,
    request: CreateAccountRequestDto,
  ) {
    // Check for duplicate account type + currency combination
    const existingAccount =
      await this.accountsRepository.findAccountByUserAndType(
        userId,
        request.accountType,
        request.currency,
      );

    if (existingAccount) {
      throw new ConflictException({
        error: {
          code: ErrorCodes.DUPLICATE_ACCOUNT,
          message: `Account with type '${request.accountType}' and currency '${request.currency}' already exists for this user`,
        },
      });
    }
  }
}
