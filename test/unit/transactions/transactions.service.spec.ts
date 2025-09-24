import {
  NotFoundException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TransactionsService } from '../../../src/transactions/transactions.service';
import { TransactionsRepository } from '../../../src/transactions/repositories/transactions.repository';
import { MockFactory } from '../../helpers/mock-factory';
import { ErrorCodes } from '../../../src/common/constants/error-codes';
import { TransactionMapper } from '../../../src/transactions/mappers/transaction.mapper';
import { TransactionType } from '../../../src/transactions/enums/transaction-type.enum';

// Mock the uuid module
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-uuid-123'),
}));

// Mock the TransactionMapper
jest.mock('../../../src/transactions/mappers/transaction.mapper');

describe('TransactionsService', () => {
  let service: TransactionsService;
  let mockTransactionsRepository: jest.Mocked<TransactionsRepository>;
  let mockTransactionMapper: jest.Mocked<typeof TransactionMapper>;

  beforeEach(async () => {
    mockTransactionsRepository = {
      findTransactionById: jest.fn(),
      findAccountById: jest.fn(),
      findUserById: jest.fn(),
      findTransactionsWithPagination: jest.fn(),
      countTransactions: jest.fn(),
      createTransactionWithBalanceUpdate: jest.fn(),
    } as any;

    mockTransactionMapper = TransactionMapper as jest.Mocked<
      typeof TransactionMapper
    >;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: TransactionsRepository,
          useValue: mockTransactionsRepository,
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);

    // Reset all mocks
    jest.clearAllMocks();
  });

  describe('createTransaction', () => {
    const txId = 'test-tx-id';
    const mockAccount = MockFactory.createAccount({
      id: 'account-123',
      user_id: 'user-123',
      balance: '100.00',
      status: 'active',
    });
    const mockRequest = MockFactory.createTransactionRequest({
      accountId: 'account-123',
      type: TransactionType.DEPOSIT,
      amount: '50.00',
      description: 'Test deposit',
    });

    describe('when transaction is successful', () => {
      it('should create a deposit transaction successfully', async () => {
        // Arrange
        const expectedTransaction = MockFactory.createTransaction({
          id: txId,
          account_id: mockAccount.id,
          user_id: mockAccount.user_id,
          type: TransactionType.DEPOSIT,
          direction: 1,
          amount: '50.00',
          balance_before: '100.00',
          balance_after: '150.00',
        });

        mockTransactionsRepository.findTransactionById.mockResolvedValue(null);
        mockTransactionsRepository.findAccountById.mockResolvedValue(mockAccount);
        mockTransactionsRepository.createTransactionWithBalanceUpdate.mockResolvedValue(expectedTransaction);
        mockTransactionMapper.toDto.mockReturnValue(expectedTransaction as any);

        // Act
        const result = await service.createTransaction(txId, mockRequest);

        // Assert
        expect(mockTransactionsRepository.findTransactionById).toHaveBeenCalledWith(txId);
        expect(mockTransactionsRepository.findAccountById).toHaveBeenCalledWith(mockAccount.id, true);
        expect(mockTransactionsRepository.createTransactionWithBalanceUpdate).toHaveBeenCalled();
        expect(result).toEqual({
          transaction: expectedTransaction,
          isNewTransaction: true,
        });
      });

      it('should create a withdrawal transaction successfully', async () => {
        // Arrange
        const withdrawalRequest = MockFactory.createTransactionRequest({
          accountId: 'account-123',
          type: TransactionType.WITHDRAWAL,
          amount: '30.00',
        });

        const expectedTransaction = MockFactory.createTransaction({
          id: txId,
          type: TransactionType.WITHDRAWAL,
          direction: -1,
          amount: '30.00',
          balance_before: '100.00',
          balance_after: '70.00',
        });

        mockTransactionsRepository.findTransactionById.mockResolvedValue(null);
        mockTransactionsRepository.findAccountById.mockResolvedValue(mockAccount);
        mockTransactionsRepository.createTransactionWithBalanceUpdate.mockResolvedValue(expectedTransaction);
        mockTransactionMapper.toDto.mockReturnValue(expectedTransaction as any);

        // Act
        const result = await service.createTransaction(txId, withdrawalRequest);

        // Assert
        expect(result).toEqual({
          transaction: expectedTransaction,
          isNewTransaction: true,
        });
      });

      it('should handle idempotent requests correctly', async () => {
        // Arrange
        const existingTransaction = MockFactory.createTransaction({
          id: txId,
          account_id: mockRequest.accountId,
          type: mockRequest.type,
          amount: mockRequest.amount,
          description: mockRequest.description,
          external_ref: null,
        });

        mockTransactionsRepository.findTransactionById.mockResolvedValue(existingTransaction);
        mockTransactionMapper.toDto.mockReturnValue(existingTransaction as any);

        // Act
        const result = await service.createTransaction(txId, mockRequest);

        // Assert
        expect(mockTransactionsRepository.findTransactionById).toHaveBeenCalledWith(txId);
        expect(mockTransactionsRepository.findAccountById).not.toHaveBeenCalled();
        expect(result).toEqual({
          transaction: existingTransaction,
          isNewTransaction: false,
        });
      });
    });

    describe('when transaction fails', () => {
      it('should throw ConflictException for duplicate transaction ID with different parameters', async () => {
        // Arrange
        const existingTransaction = MockFactory.createTransaction({
          id: txId,
          account_id: 'different-account',
          type: TransactionType.WITHDRAWAL,
          amount: '100.00',
        });

        mockTransactionsRepository.findTransactionById.mockResolvedValue(existingTransaction);

        // Act & Assert
        await expect(service.createTransaction(txId, mockRequest)).rejects.toThrow(
          new ConflictException({
            error: {
              code: ErrorCodes.DUPLICATE_TRANSACTION_ID,
              message: `Transaction with ID ${txId} already exists with different parameters`,
            },
          }),
        );

        expect(mockTransactionsRepository.findAccountById).not.toHaveBeenCalled();
      });

      it('should throw NotFoundException when account does not exist', async () => {
        // Arrange
        mockTransactionsRepository.findTransactionById.mockResolvedValue(null);
        mockTransactionsRepository.findAccountById.mockResolvedValue(null);

        // Act & Assert
        await expect(service.createTransaction(txId, mockRequest)).rejects.toThrow(
          new NotFoundException({
            error: {
              code: ErrorCodes.ACCOUNT_NOT_FOUND,
              message: `Account with ID ${mockRequest.accountId} not found`,
            },
          }),
        );
      });

      it('should throw UnprocessableEntityException when account is not active', async () => {
        // Arrange
        const inactiveAccount = { ...mockAccount, status: 'suspended' };
        
        mockTransactionsRepository.findTransactionById.mockResolvedValue(null);
        mockTransactionsRepository.findAccountById.mockResolvedValue(inactiveAccount);

        // Act & Assert
        await expect(service.createTransaction(txId, mockRequest)).rejects.toThrow(
          new UnprocessableEntityException({
            error: {
              code: ErrorCodes.ACCOUNT_NOT_ACTIVE,
              message: 'Account is suspended and cannot process transactions',
            },
          }),
        );
      });

      it('should throw UnprocessableEntityException for insufficient funds', async () => {
        // Arrange
        const withdrawalRequest = MockFactory.createTransactionRequest({
          accountId: 'account-123',
          type: TransactionType.WITHDRAWAL,
          amount: '200.00', // More than available balance
        });

        mockTransactionsRepository.findTransactionById.mockResolvedValue(null);
        mockTransactionsRepository.findAccountById.mockResolvedValue(mockAccount);

        // Act & Assert
        await expect(service.createTransaction(txId, withdrawalRequest)).rejects.toThrow(
          new UnprocessableEntityException({
            error: {
              code: ErrorCodes.INSUFFICIENT_FUNDS,
              message: 'Account balance insufficient for requested debit',
              details: {
                requested_amount: '200.00',
                available_balance: '100.00',
              },
            },
          }),
        );
      });
    });
  });

  describe('getTransactionsByAccountId', () => {
    const accountId = 'account-123';
    const mockQuery = {
      page: 1,
      limit: 10,
      type: TransactionType.DEPOSIT,
    };

    it('should return transactions for valid account', async () => {
      // Arrange
      const mockAccount = { id: accountId };
      const mockTransactions = [MockFactory.createTransaction()];
      
      mockTransactionsRepository.findAccountById.mockResolvedValue(mockAccount as any);
      mockTransactionsRepository.findTransactionsWithPagination.mockResolvedValue(mockTransactions);
      mockTransactionsRepository.countTransactions.mockResolvedValue(1);
      mockTransactionMapper.toDtoList.mockReturnValue(mockTransactions as any);

      // Act
      const result = await service.getTransactionsByAccountId(accountId, mockQuery);

      // Assert
      expect(mockTransactionsRepository.findAccountById).toHaveBeenCalledWith(accountId);
      expect(result).toEqual({
        data: mockTransactions,
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          pages: 1,
        },
      });
    });

    it('should throw NotFoundException when account does not exist', async () => {
      // Arrange
      mockTransactionsRepository.findAccountById.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.getTransactionsByAccountId(accountId, mockQuery),
      ).rejects.toThrow(
        new NotFoundException({
          error: {
            code: ErrorCodes.ACCOUNT_NOT_FOUND,
            message: `Account with ID ${accountId} not found`,
          },
        }),
      );
    });
  });

  describe('getTransactionsByUserId', () => {
    const userId = 'user-123';
    const mockQuery = {
      page: 1,
      limit: 10,
    };

    it('should return transactions for valid user', async () => {
      // Arrange
      const mockUser = { id: userId };
      const mockTransactions = [MockFactory.createTransaction()];
      
      mockTransactionsRepository.findUserById.mockResolvedValue(mockUser as any);
      mockTransactionsRepository.findTransactionsWithPagination.mockResolvedValue(mockTransactions);
      mockTransactionsRepository.countTransactions.mockResolvedValue(1);
      mockTransactionMapper.toDtoList.mockReturnValue(mockTransactions as any);

      // Act
      const result = await service.getTransactionsByUserId(userId, mockQuery);

      // Assert
      expect(mockTransactionsRepository.findUserById).toHaveBeenCalledWith(userId);
      expect(result).toEqual({
        data: mockTransactions,
        pagination: {
          page: 1,
          limit: 10,
          total: 1,
          pages: 1,
        },
      });
    });

    it('should throw NotFoundException when user does not exist', async () => {
      // Arrange
      mockTransactionsRepository.findUserById.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.getTransactionsByUserId(userId, mockQuery),
      ).rejects.toThrow(
        new NotFoundException({
          error: {
            code: ErrorCodes.USER_NOT_FOUND,
            message: `User with ID ${userId} not found`,
          },
        }),
      );
    });
  });
});