import { NotFoundException, ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AccountsService } from '../../../src/accounts/accounts.service';
import { AccountsRepository } from '../../../src/accounts/repositories/accounts.repository';
import { MockFactory } from '../../helpers/mock-factory';
import { ErrorCodes } from '../../../src/common/constants/error-codes';
import { AccountMapper } from '../../../src/accounts/mappers/account.mapper';

// Mock the uuid module
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'mock-account-uuid'),
}));

// Mock the AccountMapper
jest.mock('../../../src/accounts/mappers/account.mapper');

describe('AccountsService', () => {
  let service: AccountsService;
  let mockAccountMapper: jest.Mocked<typeof AccountMapper>;
  let mockAccountsRepository: jest.Mocked<AccountsRepository>;

  beforeEach(async () => {
    mockAccountMapper = AccountMapper as jest.Mocked<typeof AccountMapper>;

    // Create mock repository
    mockAccountsRepository = {
      findUserById: jest.fn(),
      findAccountByUserAndType: jest.fn(),
      countUserAccounts: jest.fn(),
      createAccount: jest.fn(),
      findAccountsByUserId: jest.fn(),
      findAccountById: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccountsService,
        {
          provide: AccountsRepository,
          useValue: mockAccountsRepository,
        },
      ],
    }).compile();

    service = module.get<AccountsService>(AccountsService);

    // Reset all mocks
    jest.clearAllMocks();
  });

  describe('createAccount', () => {
    const userId = 'user-123';
    const mockUser = MockFactory.createUser({ id: userId });
    const mockRequest = MockFactory.createAccountRequest({
      accountName: 'Savings Account',
      accountType: 'savings',
      currency: 'USD',
    });

    describe('when account creation is successful', () => {
      it('should create account successfully for new user (first account)', async () => {
        // Arrange
        const expectedAccount = MockFactory.createAccount({
          id: 'mock-account-uuid',
          user_id: userId,
          account_name: mockRequest.accountName,
          account_type: mockRequest.accountType,
          currency: mockRequest.currency,
          is_default: true,
          balance: '0.00',
        });

        // Mock repository methods
        mockAccountsRepository.findUserById.mockResolvedValue(mockUser);
        mockAccountsRepository.findAccountByUserAndType.mockResolvedValue(null);
        mockAccountsRepository.countUserAccounts.mockResolvedValue(0);
        mockAccountsRepository.createAccount.mockResolvedValue(expectedAccount);
        mockAccountMapper.toDto.mockReturnValue(expectedAccount as any);

        // Act
        const result = await service.createAccount(userId, mockRequest);

        // Assert
        expect(mockAccountsRepository.findUserById).toHaveBeenCalledWith(userId);
        expect(mockAccountsRepository.findAccountByUserAndType).toHaveBeenCalledWith(
          userId,
          mockRequest.accountType,
          mockRequest.currency,
        );
        expect(mockAccountsRepository.countUserAccounts).toHaveBeenCalledWith(userId);
        expect(mockAccountsRepository.createAccount).toHaveBeenCalledWith({
          userId,
          accountName: mockRequest.accountName,
          accountType: mockRequest.accountType,
          currency: mockRequest.currency,
          isDefault: true,
        });
        expect(result).toEqual(expectedAccount);
      });

      it('should create account successfully for existing user (not default)', async () => {
        // Arrange
        const expectedAccount = MockFactory.createAccount({
          is_default: false,
        });

        // Mock repository methods
        mockAccountsRepository.findUserById.mockResolvedValue(mockUser);
        mockAccountsRepository.findAccountByUserAndType.mockResolvedValue(null);
        mockAccountsRepository.countUserAccounts.mockResolvedValue(1); // User has existing accounts
        mockAccountsRepository.createAccount.mockResolvedValue(expectedAccount);
        mockAccountMapper.toDto.mockReturnValue(expectedAccount as any);

        // Act
        const result = await service.createAccount(userId, mockRequest);

        // Assert
        expect(mockAccountsRepository.createAccount).toHaveBeenCalledWith({
          userId,
          accountName: mockRequest.accountName,
          accountType: mockRequest.accountType,
          currency: mockRequest.currency,
          isDefault: false, // Should be false since user has existing accounts
        });
        expect(result).toEqual(expectedAccount);
      });
    });

    describe('when validation fails', () => {
      it('should throw NotFoundException when user does not exist', async () => {
        // Arrange
        mockAccountsRepository.findUserById.mockResolvedValue(null);

        // Act & Assert
        await expect(
          service.createAccount(userId, mockRequest),
        ).rejects.toThrow(
          new NotFoundException({
            error: {
              code: ErrorCodes.USER_NOT_FOUND,
              message: `User with ID ${userId} not found`,
            },
          }),
        );

        expect(mockAccountsRepository.createAccount).not.toHaveBeenCalled();
      });

      it('should throw ConflictException when account with same type and currency exists', async () => {
        // Arrange
        const existingAccount = MockFactory.createAccount({
          user_id: userId,
          account_type: mockRequest.accountType,
          currency: mockRequest.currency,
        });

        // Mock repository methods
        mockAccountsRepository.findUserById.mockResolvedValue(mockUser);
        mockAccountsRepository.findAccountByUserAndType.mockResolvedValue(existingAccount);

        // Act & Assert
        await expect(
          service.createAccount(userId, mockRequest),
        ).rejects.toThrow(
          new ConflictException({
            error: {
              code: ErrorCodes.DUPLICATE_ACCOUNT,
              message: `Account with type '${mockRequest.accountType}' and currency '${mockRequest.currency}' already exists for this user`,
            },
          }),
        );

        expect(mockAccountsRepository.createAccount).not.toHaveBeenCalled();
      });
    });
  });

  describe('getAccountsByUserId', () => {
    const userId = 'user-123';
    const mockUser = MockFactory.createUser({ id: userId });
    const mockAccounts = [
      MockFactory.createAccount({ user_id: userId, is_default: true }),
      MockFactory.createAccount({ user_id: userId, is_default: false }),
    ];

    it('should return accounts for valid user', async () => {
      // Arrange
      mockAccountsRepository.findUserById.mockResolvedValue(mockUser);
      mockAccountsRepository.findAccountsByUserId.mockResolvedValue(mockAccounts);
      mockAccountMapper.toDtoList.mockReturnValue(mockAccounts as any);

      // Act
      const result = await service.getAccountsByUserId(userId);

      // Assert
      expect(mockAccountsRepository.findUserById).toHaveBeenCalledWith(userId);
      expect(mockAccountsRepository.findAccountsByUserId).toHaveBeenCalledWith(userId, {
        page: 1, // DEFAULT_PAGE
        limit: 10, // DEFAULT_LIMIT
        offset: 0, // (page - 1) * limit
      });
      expect(result).toEqual({
        data: mockAccounts,
      });
    });

    it('should return accounts with pagination', async () => {
      // Arrange
      const pagination = { page: 2, limit: 5 };
      mockAccountsRepository.findUserById.mockResolvedValue(mockUser);
      mockAccountsRepository.findAccountsByUserId.mockResolvedValue(mockAccounts);
      mockAccountMapper.toDtoList.mockReturnValue(mockAccounts as any);

      // Act
      const result = await service.getAccountsByUserId(userId, pagination);

      // Assert
      expect(mockAccountsRepository.findAccountsByUserId).toHaveBeenCalledWith(userId, {
        page: 2,
        limit: 5,
        offset: 5, // (page - 1) * limit = (2 - 1) * 5 = 5
      });
      expect(result).toEqual({
        data: mockAccounts,
      });
    });

    it('should use default pagination when not provided', async () => {
      // Arrange
      mockAccountsRepository.findUserById.mockResolvedValue(mockUser);
      mockAccountsRepository.findAccountsByUserId.mockResolvedValue(mockAccounts);
      mockAccountMapper.toDtoList.mockReturnValue(mockAccounts as any);

      // Act
      await service.getAccountsByUserId(userId);

      // Assert
      expect(mockAccountsRepository.findAccountsByUserId).toHaveBeenCalledWith(userId, {
        page: 1, // DEFAULT_PAGE
        limit: 10, // DEFAULT_LIMIT
        offset: 0, // (DEFAULT_PAGE - 1) * DEFAULT_LIMIT = 0
      });
    });

    it('should throw NotFoundException when user does not exist', async () => {
      // Arrange
      mockAccountsRepository.findUserById.mockResolvedValue(null);

      // Act & Assert
      await expect(service.getAccountsByUserId(userId)).rejects.toThrow(
        new NotFoundException({
          error: {
            code: ErrorCodes.USER_NOT_FOUND,
            message: `User with ID ${userId} not found`,
          },
        }),
      );

      expect(mockAccountsRepository.findUserById).toHaveBeenCalledWith(userId);
      expect(mockAccountsRepository.findAccountsByUserId).not.toHaveBeenCalled();
    });
  });

  describe('getAccountById', () => {
    const accountId = 'account-123';
    const mockAccount = MockFactory.createAccount({ id: accountId });

    it('should return account when it exists', async () => {
      // Arrange
      mockAccountsRepository.findAccountById.mockResolvedValue(mockAccount);
      mockAccountMapper.toDto.mockReturnValue(mockAccount as any);

      // Act
      const result = await service.getAccountById(accountId);

      // Assert
      expect(mockAccountsRepository.findAccountById).toHaveBeenCalledWith(accountId);
      expect(result).toEqual(mockAccount);
    });

    it('should return null when account does not exist', async () => {
      // Arrange
      mockAccountsRepository.findAccountById.mockResolvedValue(null);

      // Act
      const result = await service.getAccountById(accountId);

      // Assert
      expect(mockAccountsRepository.findAccountById).toHaveBeenCalledWith(accountId);
      expect(result).toBeNull();
      expect(mockAccountMapper.toDto).not.toHaveBeenCalled();
    });
  });
});
