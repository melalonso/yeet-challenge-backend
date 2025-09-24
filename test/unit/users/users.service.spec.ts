import { NotFoundException, ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from '../../../src/users/users.service';
import { UsersRepository } from '../../../src/users/repositories/users.repository';
import { MockFactory } from '../../helpers/mock-factory';
import { ErrorCodes } from '../../../src/common/constants/error-codes';
import { UserMapper } from '../../../src/users/mappers/user.mapper';
import { TransactionMapper } from '../../../src/transactions/mappers/transaction.mapper';
import { SortOrder } from '../../../src/shared/enums/sort-order.enum';
import { UserStatus } from '../../../src/users/enums/user-status.enum';
import type { SortableUserFields } from '../../../src/users/dtos/user.dto';
import type { CreateUserRequestDto } from '../../../src/users/dtos/create-user-request.dto';

// Mock the mappers
jest.mock('../../../src/users/mappers/user.mapper');
jest.mock('../../../src/transactions/mappers/transaction.mapper');

describe('UsersService', () => {
  let service: UsersService;
  let mockUsersRepository: jest.Mocked<Pick<UsersRepository, keyof UsersRepository>>;
  let mockUserMapper: jest.Mocked<typeof UserMapper>;
  let mockTransactionMapper: jest.Mocked<typeof TransactionMapper>;

  beforeEach(async () => {
    mockUsersRepository = {
      findUsersWithPagination: jest.fn(),
      countUsers: jest.fn(),
      findUserById: jest.fn(),
      findUserByUsernameOrEmail: jest.fn(),
      createUser: jest.fn(),
      findUserDetailsData: jest.fn(),
    } as any;

    mockUserMapper = UserMapper as jest.Mocked<typeof UserMapper>;
    mockTransactionMapper = TransactionMapper as jest.Mocked<
      typeof TransactionMapper
    >;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: UsersRepository,
          useValue: mockUsersRepository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);

    // Reset all mocks
    jest.clearAllMocks();
  });

  describe('getUsers', () => {
    const mockUsers = [MockFactory.createUser(), MockFactory.createUser()];

    const mockQuery = {
      page: 1,
      limit: 10,
      sort: 'createdAt' as SortableUserFields,
      order: SortOrder.DESC,
    };

    it('should return paginated users list', async () => {
      // Arrange
      mockUsersRepository.findUsersWithPagination.mockResolvedValue(mockUsers);
      mockUsersRepository.countUsers.mockResolvedValue(2);
      mockUserMapper.toDtoList.mockReturnValue(mockUsers as any);

      // Act
      const result = await service.getUsers(mockQuery);

      // Assert
      expect(mockUsersRepository.findUsersWithPagination).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        offset: 0,
        sortField: 'created_at',
        sortOrder: 'desc',
      });
      expect(mockUsersRepository.countUsers).toHaveBeenCalled();
      expect(result).toEqual({
        data: mockUsers,
        pagination: {
          page: 1,
          limit: 10,
          total: 2,
          pages: 1,
        },
      });
    });

    it('should handle totalBalance sort correctly', async () => {
      // Arrange
      const queryWithTotalBalance = {
        ...mockQuery,
        sort: 'totalBalance' as SortableUserFields,
      };

      mockUsersRepository.findUsersWithPagination.mockResolvedValue(mockUsers);
      mockUsersRepository.countUsers.mockResolvedValue(2);
      mockUserMapper.toDtoList.mockReturnValue(mockUsers as any);

      // Act
      await service.getUsers(queryWithTotalBalance);

      // Assert
      expect(mockUsersRepository.findUsersWithPagination).toHaveBeenCalledWith(
        expect.objectContaining({
          sortField: 'total_balance',
        }),
      );
    });

    it('should handle pagination correctly', async () => {
      // Arrange
      const queryWithPagination = {
        ...mockQuery,
        page: 3,
        limit: 5,
      };

      mockUsersRepository.findUsersWithPagination.mockResolvedValue(mockUsers);
      mockUsersRepository.countUsers.mockResolvedValue(20);
      mockUserMapper.toDtoList.mockReturnValue(mockUsers as any);

      // Act
      const result = await service.getUsers(queryWithPagination);

      // Assert
      expect(mockUsersRepository.findUsersWithPagination).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 3,
          limit: 5,
          offset: 10, // (3-1) * 5 = 10
        }),
      );
      expect(result.pagination).toEqual({
        page: 3,
        limit: 5,
        total: 20,
        pages: 4, // Math.ceil(20 / 5) = 4
      });
    });

    it('should handle different sort fields', async () => {
      // Arrange
      const queryWithEmailSort = {
        ...mockQuery,
        sort: 'username' as SortableUserFields,
        order: SortOrder.ASC,
      };

      mockUsersRepository.findUsersWithPagination.mockResolvedValue(mockUsers);
      mockUsersRepository.countUsers.mockResolvedValue(2);
      mockUserMapper.toDtoList.mockReturnValue(mockUsers as any);

      // Act
      await service.getUsers(queryWithEmailSort);

      // Assert
      expect(mockUsersRepository.findUsersWithPagination).toHaveBeenCalledWith(
        expect.objectContaining({
          sortField: 'username',
          sortOrder: 'asc',
        }),
      );
    });
  });

  describe('getUserById', () => {
    const userId = 'user-123';
    const mockUser = MockFactory.createUser({ id: userId });

    it('should return user when it exists', async () => {
      // Arrange
      mockUsersRepository.findUserById.mockResolvedValue(mockUser);
      mockUserMapper.toDto.mockReturnValue(mockUser as any);

      // Act
      const result = await service.getUserById(userId);

      // Assert
      expect(mockUsersRepository.findUserById).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockUser);
    });

    it('should return null when user does not exist', async () => {
      // Arrange
      mockUsersRepository.findUserById.mockResolvedValue(null);

      // Act
      const result = await service.getUserById(userId);

      // Assert
      expect(mockUsersRepository.findUserById).toHaveBeenCalledWith(userId);
      expect(result).toBeNull();
      expect(mockUserMapper.toDto).not.toHaveBeenCalled();
    });
  });

  describe('getUserDetails', () => {
    const userId = 'user-123';
    const mockUser = MockFactory.createUser({ id: userId });
    const mockAccounts = [
      MockFactory.createAccount({
        id: 'account-1',
        user_id: userId,
        currency: 'USD',
        balance: '100.00',
        status: 'active',
        is_default: true,
      }),
      MockFactory.createAccount({
        id: 'account-2',
        user_id: userId,
        currency: 'EUR',
        balance: '50.00',
        status: 'active',
        is_default: false,
      }),
    ];
    const mockTransactions = [
      MockFactory.createTransaction({ user_id: userId }),
      MockFactory.createTransaction({ user_id: userId }),
    ];

    it('should return user details with accounts and transactions', async () => {
      // Arrange
      mockUsersRepository.findUserById.mockResolvedValue(mockUser);
      mockUsersRepository.findUserDetailsData.mockResolvedValue({
        accounts: mockAccounts,
        recentTransactions: mockTransactions,
      });
      mockTransactionMapper.toDtoList.mockReturnValue(mockTransactions as any);

      // Act
      const result = await service.getUserDetails(userId);

      // Assert
      expect(mockUsersRepository.findUserById).toHaveBeenCalledWith(userId);
      expect(mockUsersRepository.findUserDetailsData).toHaveBeenCalledWith(
        userId,
        20, // DEFAULT_USER_DETAILS_TRANSACTION_LIMIT
      );

      expect(result).toEqual({
        userId,
        accounts: [
          {
            id: 'account-1',
            currency: 'USD',
            balance: '100.00',
            status: 'active',
            isDefault: true,
          },
          {
            id: 'account-2',
            currency: 'EUR',
            balance: '50.00',
            status: 'active',
            isDefault: false,
          },
        ],
        recentTransactions: mockTransactions,
      });
    });

    it('should throw NotFoundException when user does not exist', async () => {
      // Arrange
      mockUsersRepository.findUserById.mockResolvedValue(null);

      // Act & Assert
      await expect(service.getUserDetails(userId)).rejects.toThrow(
        new NotFoundException({
          error: {
            code: ErrorCodes.USER_NOT_FOUND,
            message: `User with ID ${userId} not found`,
          },
        }),
      );

      expect(mockUsersRepository.findUserById).toHaveBeenCalledWith(userId);
      expect(mockUsersRepository.findUserDetailsData).not.toHaveBeenCalled();
    });

    it('should handle empty accounts and transactions', async () => {
      // Arrange
      mockUsersRepository.findUserById.mockResolvedValue(mockUser);
      mockUsersRepository.findUserDetailsData.mockResolvedValue({
        accounts: [],
        recentTransactions: [],
      });
      mockTransactionMapper.toDtoList.mockReturnValue([]);

      // Act
      const result = await service.getUserDetails(userId);

      // Assert
      expect(result).toEqual({
        userId,
        accounts: [],
        recentTransactions: [],
      });
    });

    it('should call repository with correct parameters', async () => {
      // Arrange
      mockUsersRepository.findUserById.mockResolvedValue(mockUser);
      mockUsersRepository.findUserDetailsData.mockResolvedValue({
        accounts: mockAccounts,
        recentTransactions: mockTransactions,
      });
      mockTransactionMapper.toDtoList.mockReturnValue(mockTransactions as any);

      // Act
      await service.getUserDetails(userId);

      // Assert
      expect(mockUsersRepository.findUserDetailsData).toHaveBeenCalledWith(
        userId,
        20, // DEFAULT_USER_DETAILS_TRANSACTION_LIMIT
      );
    });
  });

  describe('createUser', () => {
    const createUserDto: CreateUserRequestDto = {
      username: 'testuser',
      email: 'test@example.com',
      status: UserStatus.ACTIVE,
    };

    it('should create a new user successfully', async () => {
      // Arrange
      const newUser = MockFactory.createUser({
        id: 'new-user-id',
        username: createUserDto.username,
        email: createUserDto.email,
        status: createUserDto.status,
      });

      mockUsersRepository.findUserByUsernameOrEmail.mockResolvedValue(null);
      mockUsersRepository.createUser.mockResolvedValue(newUser);
      mockUserMapper.toDto.mockReturnValue(newUser as any);

      // Act
      const result = await service.createUser(createUserDto);

      // Assert
      expect(mockUsersRepository.findUserByUsernameOrEmail).toHaveBeenCalledWith(
        createUserDto.username,
        createUserDto.email,
      );
      expect(mockUsersRepository.createUser).toHaveBeenCalledWith({
        username: createUserDto.username,
        email: createUserDto.email,
        status: createUserDto.status,
      });
      expect(mockUserMapper.toDto).toHaveBeenCalledWith(newUser);
      expect(result).toEqual(newUser);
    });

    it('should create user with default status when not provided', async () => {
      // Arrange
      const createUserDtoWithoutStatus = {
        username: 'testuser',
        email: 'test@example.com',
      };
      const newUser = MockFactory.createUser({
        status: UserStatus.ACTIVE,
      });

      mockUsersRepository.findUserByUsernameOrEmail.mockResolvedValue(null);
      mockUsersRepository.createUser.mockResolvedValue(newUser);
      mockUserMapper.toDto.mockReturnValue(newUser as any);

      // Act
      await service.createUser(createUserDtoWithoutStatus);

      // Assert
      expect(mockUsersRepository.createUser).toHaveBeenCalledWith(
        expect.objectContaining({
          status: UserStatus.ACTIVE,
        }),
      );
    });

    it('should throw ConflictException when username already exists', async () => {
      // Arrange
      const existingUser = MockFactory.createUser({
        username: createUserDto.username,
        email: 'different@example.com',
      });
      mockUsersRepository.findUserByUsernameOrEmail.mockResolvedValue(existingUser);

      // Act & Assert
      await expect(service.createUser(createUserDto)).rejects.toThrow(
        new ConflictException({
          error: {
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'User with this username already exists',
          },
        }),
      );

      expect(mockUsersRepository.findUserByUsernameOrEmail).toHaveBeenCalledWith(
        createUserDto.username,
        createUserDto.email,
      );
      expect(mockUsersRepository.createUser).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when email already exists', async () => {
      // Arrange
      const existingUser = MockFactory.createUser({
        username: 'differentuser',
        email: createUserDto.email,
      });
      mockUsersRepository.findUserByUsernameOrEmail.mockResolvedValue(existingUser);

      // Act & Assert
      await expect(service.createUser(createUserDto)).rejects.toThrow(
        new ConflictException({
          error: {
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'User with this email already exists',
          },
        }),
      );

      expect(mockUsersRepository.findUserByUsernameOrEmail).toHaveBeenCalledWith(
        createUserDto.username,
        createUserDto.email,
      );
      expect(mockUsersRepository.createUser).not.toHaveBeenCalled();
    });

    it('should call repository with correct user data', async () => {
      // Arrange
      const newUser = MockFactory.createUser();
      mockUsersRepository.findUserByUsernameOrEmail.mockResolvedValue(null);
      mockUsersRepository.createUser.mockResolvedValue(newUser);
      mockUserMapper.toDto.mockReturnValue(newUser as any);

      // Act
      await service.createUser(createUserDto);

      // Assert
      expect(mockUsersRepository.createUser).toHaveBeenCalledWith({
        username: createUserDto.username,
        email: createUserDto.email,
        status: createUserDto.status,
      });
    });
  });
});
