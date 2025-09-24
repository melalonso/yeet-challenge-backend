import {
  Controller,
  Get,
  Post,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AccountsService } from './accounts.service';
import {
  AjvBody,
  AjvQuery,
  AjvParam,
} from '../common/decorators/ajv-query.decorator';
import type { AccountDto } from './dtos/account.dto';
import type { CreateAccountRequestDto } from './dtos/create-account-request.dto';
import type { AccountsListResponseDto } from './dtos/accounts-list-response.dto';
import type { AccountPaginationQueryDto } from './dtos/account-pagination-query.dto';
import { UuidSchema } from '../common/schemas/validation.schemas';
import { CreateAccountRequestSchema } from './schemas/create-account-request.schema';
import { AccountPaginationQuerySchema } from './schemas/account-pagination-query.schema';
import { ErrorCodes } from '../common/constants/error-codes';
import {
  DEFAULT_PAGE,
  DEFAULT_LIMIT,
} from '../shared/constants/default-values';

@ApiTags('Accounts')
@Controller('v1')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Post('users/:userId/accounts')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create new account for user' })
  @ApiResponse({
    status: 201,
    description: 'Account created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  @ApiResponse({
    status: 409,
    description: 'Account already exists',
  })
  async createAccount(
    @AjvParam({ schema: UuidSchema, paramName: 'userId' }) userId: string,
    @AjvBody(CreateAccountRequestSchema) body: CreateAccountRequestDto,
  ): Promise<AccountDto> {
    return this.accountsService.createAccount(userId, body);
  }

  @Get('users/:userId/accounts')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all accounts for a user' })
  @ApiResponse({
    status: 200,
    description: 'Accounts retrieved successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async getAccountsByUserId(
    @AjvParam({ schema: UuidSchema, paramName: 'userId' }) userId: string,
    @AjvQuery(AccountPaginationQuerySchema) query: AccountPaginationQueryDto,
  ): Promise<AccountsListResponseDto> {
    const queryWithDefaults: AccountPaginationQueryDto = {
      page: query.page || DEFAULT_PAGE,
      limit: query.limit || DEFAULT_LIMIT,
    };

    return this.accountsService.getAccountsByUserId(userId, queryWithDefaults);
  }

  @Get('accounts/:accountId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get account by ID' })
  @ApiResponse({
    status: 200,
    description: 'Account found',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
  })
  @ApiResponse({
    status: 404,
    description: 'Account not found',
  })
  async getAccountById(
    @AjvParam({ schema: UuidSchema, paramName: 'accountId' }) accountId: string,
  ): Promise<AccountDto> {
    const account = await this.accountsService.getAccountById(accountId);

    if (!account) {
      throw new NotFoundException({
        error: {
          code: ErrorCodes.ACCOUNT_NOT_FOUND,
          message: `Account with ID ${accountId} not found`,
        },
      });
    }

    return account;
  }
}
