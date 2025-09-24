import {
  Injectable,
  NotFoundException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { TransactionsRepository } from './repositories/transactions.repository';
import type { TransactionDto } from './dtos/transaction.dto';
import type { CreateTransactionRequestDto } from './dtos/create-transaction-request.dto';
import type { TransactionPaginationQueryDto } from './dtos/transaction-pagination-query.dto';
import type { TransactionsListResponseDto } from './dtos/transactions-list-response.dto';
import { ErrorCodes } from '../common/constants/error-codes';
import { TransactionMapper } from './mappers/transaction.mapper';
import { DirectionType } from './enums/direction.enum';
import { DecimalUtils } from '../common/utils/decimal.utils';
import { TransactionUtils } from '../common/utils/transaction.utils';
import type {
  TransactionPaginationOptions,
  CreateTransactionData,
  UpdateAccountBalanceData,
} from './interfaces/transactions-repository.interface';
import { Transaction } from '@/database/database.types';

interface CreateTransactionResult {
  transaction: TransactionDto;
  isNewTransaction: boolean;
}

@Injectable()
export class TransactionsService {
  constructor(
    private readonly transactionsRepository: TransactionsRepository,
  ) {}

  async createTransaction(
    txId: string,
    request: CreateTransactionRequestDto,
  ): Promise<CreateTransactionResult> {
    // Check for existing transaction (idempotency)
    const existingTransaction =
      await this.transactionsRepository.findTransactionById(txId);

    if (existingTransaction) {
      return this.handleExistingTransaction(txId, existingTransaction, request);
    }

    return this.handleNewTransaction(txId, request);
  }

  async getTransactionsByAccountId(
    accountId: string,
    query: TransactionPaginationQueryDto,
  ): Promise<TransactionsListResponseDto> {
    await this.checkAccountExists(accountId);

    const paginationOptions = this.preparePaginationOptions(query, {
      accountId,
    });

    const [transactions, total] = await Promise.all([
      this.transactionsRepository.findTransactionsWithPagination(
        paginationOptions,
      ),
      this.transactionsRepository.countTransactions(paginationOptions),
    ]);

    const pages = DecimalUtils.calculatePages(total, query.limit);

    return {
      data: TransactionMapper.toDtoList(transactions),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages,
      },
    };
  }

  async getTransactionsByUserId(
    userId: string,
    query: TransactionPaginationQueryDto,
  ): Promise<TransactionsListResponseDto> {
    await this.checkUserExists(userId);

    const paginationOptions = this.preparePaginationOptions(query, { userId });

    const [transactions, total] = await Promise.all([
      this.transactionsRepository.findTransactionsWithPagination(
        paginationOptions,
      ),
      this.transactionsRepository.countTransactions(paginationOptions),
    ]);

    const pages = DecimalUtils.calculatePages(total, query.limit);

    return {
      data: TransactionMapper.toDtoList(transactions),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages,
      },
    };
  }

  private handleExistingTransaction(
    txId: string,
    existingTransaction: Transaction,
    request: CreateTransactionRequestDto,
  ) {
    const isSameRequest = TransactionUtils.areTransactionRequestsIdentical(
      existingTransaction,
      request,
    );

    if (isSameRequest) {
      return {
        transaction: TransactionMapper.toDto(existingTransaction),
        isNewTransaction: false,
      };
    } else {
      throw new ConflictException({
        error: {
          code: ErrorCodes.DUPLICATE_TRANSACTION_ID,
          message: `Transaction with ID ${txId} already exists with different parameters`,
        },
      });
    }
  }

  private async handleNewTransaction(
    txId: string,
    request: CreateTransactionRequestDto,
  ) {
    const account = await this.validateAndLockAccount(request.accountId);

    const { currentBalance, amount, direction, newBalance } =
      await this.validateAndCalculateAmounts(request, account.balance);

    const transactionData = this.prepareTransactionData(
      txId,
      request,
      account.user_id,
      direction,
      amount,
      currentBalance,
      newBalance,
    );

    const balanceData = this.prepareBalanceUpdateData(
      request.accountId,
      newBalance,
    );

    const transaction =
      await this.transactionsRepository.createTransactionWithBalanceUpdate(
        transactionData,
        balanceData,
      );

    return {
      transaction: TransactionMapper.toDto(transaction),
      isNewTransaction: true,
    };
  }

  private async validateAndLockAccount(accountId: string) {
    const account = await this.transactionsRepository.findAccountById(
      accountId,
      true,
    );

    if (!account) {
      throw new NotFoundException({
        error: {
          code: ErrorCodes.ACCOUNT_NOT_FOUND,
          message: `Account with ID ${accountId} not found`,
        },
      });
    }

    if (!TransactionUtils.isAccountActiveForTransactions(account.status)) {
      throw new UnprocessableEntityException({
        error: {
          code: ErrorCodes.ACCOUNT_NOT_ACTIVE,
          message: `Account is ${account.status} and cannot process transactions`,
        },
      });
    }

    return account;
  }

  private async validateAndCalculateAmounts(
    request: CreateTransactionRequestDto,
    accountBalance: string,
  ) {
    // Validate amount format and positivity using Decimal.js
    try {
      if (!DecimalUtils.isPositive(request.amount)) {
        throw new Error('Transaction amount must be positive');
      }
    } catch (error) {
      throw new UnprocessableEntityException({
        error: {
          code: ErrorCodes.INVALID_AMOUNT,
          message: error.message,
        },
      });
    }

    // Determine direction based on type
    const direction = TransactionUtils.getTransactionDirection(request.type);

    // Calculate new balance using precise decimal arithmetic
    const newBalance = DecimalUtils.calculateNewBalance(
      accountBalance,
      request.amount,
      direction,
    );

    // Check for insufficient funds on debit transactions
    if (
      direction === DirectionType.NEGATIVE &&
      !DecimalUtils.hasSufficientBalance(accountBalance, request.amount)
    ) {
      throw new UnprocessableEntityException({
        error: {
          code: ErrorCodes.INSUFFICIENT_FUNDS,
          message: 'Account balance insufficient for requested debit',
          details: {
            requested_amount: request.amount,
            available_balance: accountBalance,
          },
        },
      });
    }

    return {
      currentBalance: accountBalance,
      amount: request.amount,
      direction,
      newBalance,
    };
  }

  private prepareTransactionData(
    txId: string,
    request: CreateTransactionRequestDto,
    userId: string,
    direction: DirectionType,
    amount: string,
    currentBalance: string,
    newBalance: string,
  ): CreateTransactionData {
    return {
      id: txId,
      accountId: request.accountId,
      userId,
      type: request.type,
      direction,
      amount,
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
      description: request.description,
      externalRef: request.externalRef,
    };
  }

  private prepareBalanceUpdateData(
    accountId: string,
    newBalance: string,
  ): UpdateAccountBalanceData {
    return {
      accountId,
      balance: newBalance,
    };
  }

  private async checkAccountExists(accountId: string): Promise<void> {
    const account =
      await this.transactionsRepository.findAccountById(accountId);
    if (!account) {
      throw new NotFoundException({
        error: {
          code: ErrorCodes.ACCOUNT_NOT_FOUND,
          message: `Account with ID ${accountId} not found`,
        },
      });
    }
  }

  private async checkUserExists(userId: string): Promise<void> {
    const user = await this.transactionsRepository.findUserById(userId);
    if (!user) {
      throw new NotFoundException({
        error: {
          code: ErrorCodes.USER_NOT_FOUND,
          message: `User with ID ${userId} not found`,
        },
      });
    }
  }

  private preparePaginationOptions(
    query: TransactionPaginationQueryDto,
    filters: { accountId?: string; userId?: string } = {},
  ): TransactionPaginationOptions {
    const offset = DecimalUtils.calculateOffset(query.page, query.limit);

    const options: TransactionPaginationOptions = {
      page: query.page,
      limit: query.limit,
      offset,
    };

    // Add filters
    if (filters.accountId) {
      options.accountId = filters.accountId;
    }

    if (filters.userId) {
      options.userId = filters.userId;
    }

    if (query.type) {
      options.type = query.type;
    }

    if (query.fromDate) {
      options.fromDate = new Date(query.fromDate);
    }

    if (query.toDate) {
      options.toDate = TransactionUtils.setEndOfDay(new Date(query.toDate));
    }

    return options;
  }
}
