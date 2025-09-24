import {
  Controller,
  Get,
  Put,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { TransactionsService } from './transactions.service';
import {
  AjvBody,
  AjvQuery,
  AjvParam,
} from '../common/decorators/ajv-query.decorator';
import type { CreateTransactionRequestDto } from './dtos/create-transaction-request.dto';
import type { TransactionPaginationQueryDto } from './dtos/transaction-pagination-query.dto';
import type { TransactionsListResponseDto } from './dtos/transactions-list-response.dto';
import { UuidSchema } from '../common/schemas/validation.schemas';
import { CreateTransactionRequestSchema } from './schemas/create-transaction-request.schema';
import { TransactionPaginationQuerySchema } from './schemas/transaction-pagination-query.schema';
import {
  DEFAULT_PAGE,
  DEFAULT_TRANSACTION_LIST_LIMIT,
} from '../shared/constants/default-values';

@ApiTags('Transactions')
@Controller('v1')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Put('transactions/:txId')
  @ApiOperation({ summary: 'Create or update transaction (idempotent)' })
  @ApiResponse({
    status: 200,
    description: 'Transaction processed successfully (existing)',
  })
  @ApiResponse({
    status: 201,
    description: 'Transaction created successfully (new)',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Account not found',
  })
  @ApiResponse({
    status: 409,
    description: 'Transaction ID exists with different parameters',
  })
  @ApiResponse({
    status: 422,
    description:
      'Business rule violation (insufficient funds, invalid amount, etc.)',
  })
  async createTransaction(
    @AjvParam({ schema: UuidSchema, paramName: 'txId' }) txId: string,
    @AjvBody(CreateTransactionRequestSchema) body: CreateTransactionRequestDto,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    const result = await this.transactionsService.createTransaction(txId, body);

    const statusCode = result.isNewTransaction
      ? HttpStatus.CREATED
      : HttpStatus.OK;
    reply.status(statusCode).send(result.transaction);
  }

  @Get('accounts/:accountId/transactions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get transaction history for an account' })
  @ApiResponse({
    status: 200,
    description: 'Transactions retrieved successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format or query parameters',
  })
  @ApiResponse({
    status: 404,
    description: 'Account not found',
  })
  async getTransactionsByAccountId(
    @AjvParam({ schema: UuidSchema, paramName: 'accountId' }) accountId: string,
    @AjvQuery(TransactionPaginationQuerySchema)
    query: TransactionPaginationQueryDto,
  ): Promise<TransactionsListResponseDto> {
    const queryWithDefaults: TransactionPaginationQueryDto = {
      page: query.page || DEFAULT_PAGE,
      limit: query.limit || DEFAULT_TRANSACTION_LIST_LIMIT,
      type: query.type,
      fromDate: query.fromDate,
      toDate: query.toDate,
    };

    return this.transactionsService.getTransactionsByAccountId(
      accountId,
      queryWithDefaults,
    );
  }

  @Get('users/:userId/transactions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get transaction history for a user' })
  @ApiResponse({
    status: 200,
    description: 'Transactions retrieved successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format or query parameters',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async getTransactionsByUserId(
    @AjvParam({ schema: UuidSchema, paramName: 'userId' }) userId: string,
    @AjvQuery(TransactionPaginationQuerySchema)
    query: TransactionPaginationQueryDto,
  ): Promise<TransactionsListResponseDto> {
    const queryWithDefaults: TransactionPaginationQueryDto = {
      page: query.page || DEFAULT_PAGE,
      limit: query.limit || DEFAULT_TRANSACTION_LIST_LIMIT,
      type: query.type,
      fromDate: query.fromDate,
      toDate: query.toDate,
    };

    return this.transactionsService.getTransactionsByUserId(
      userId,
      queryWithDefaults,
    );
  }
}
