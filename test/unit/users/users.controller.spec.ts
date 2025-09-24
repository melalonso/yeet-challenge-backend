import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { UsersController } from '../../../src/users/users.controller';
import { UsersService } from '../../../src/users/users.service';
import { MockFactory } from '../../helpers/mock-factory';
import { ErrorCodes } from '../../../src/common/constants/error-codes';
import { UserStatus } from '../../../src/users/enums/user-status.enum';
import type { CreateUserRequestDto } from '../../../src/users/dtos/create-user-request.dto';

describe('UsersController', () => {
  let controller: UsersController;
  let mockUsersService: jest.Mocked<UsersService>;

  beforeEach(async () => {
    mockUsersService = {
      createUser: jest.fn(),
      getUsers: jest.fn(),
      getUserById: jest.fn(),
      getUserDetails: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);

    // Reset all mocks
    jest.clearAllMocks();
  });

  describe('createUser', () => {
    const validCreateUserDto: CreateUserRequestDto = {
      username: 'testuser',
      email: 'test@example.com',
      status: UserStatus.ACTIVE,
    };

    it('should create a user successfully', async () => {
      // Arrange
      const createdUser = MockFactory.createUser({
        username: validCreateUserDto.username,
        email: validCreateUserDto.email,
        status: validCreateUserDto.status,
      });

      mockUsersService.createUser.mockResolvedValue(createdUser);

      // Act
      const result = await controller.createUser(validCreateUserDto);

      // Assert
      expect(mockUsersService.createUser).toHaveBeenCalledWith(
        validCreateUserDto,
      );
      expect(result).toEqual(createdUser);
    });

    it('should allow valid username with underscores and hyphens', async () => {
      // Arrange
      const validDtoWithSpecialChars = {
        ...validCreateUserDto,
        username: 'test_user-123',
      };
      const createdUser = MockFactory.createUser();

      mockUsersService.createUser.mockResolvedValue(createdUser);

      // Act
      const result = await controller.createUser(validDtoWithSpecialChars);

      // Assert
      expect(mockUsersService.createUser).toHaveBeenCalledWith(
        validDtoWithSpecialChars,
      );
      expect(result).toEqual(createdUser);
    });

    it('should pass through ConflictException from service', async () => {
      // Arrange
      const conflictError = new ConflictException({
        error: {
          code: ErrorCodes.VALIDATION_ERROR,
          message: 'User with this username already exists',
        },
      });

      mockUsersService.createUser.mockRejectedValue(conflictError);

      // Act & Assert
      await expect(controller.createUser(validCreateUserDto)).rejects.toThrow(
        conflictError,
      );

      expect(mockUsersService.createUser).toHaveBeenCalledWith(
        validCreateUserDto,
      );
    });

    it('should accept user creation without status (optional field)', async () => {
      // Arrange
      const dtoWithoutStatus = {
        username: 'testuser',
        email: 'test@example.com',
      };
      const createdUser = MockFactory.createUser();

      mockUsersService.createUser.mockResolvedValue(createdUser);

      // Act
      const result = await controller.createUser(dtoWithoutStatus);

      // Assert
      expect(mockUsersService.createUser).toHaveBeenCalledWith(
        dtoWithoutStatus,
      );
      expect(result).toEqual(createdUser);
    });

    // Note: Input validation is now handled by the @AjvBody decorator
    // which uses AjvValidationPipe. These validations are tested in integration tests.
  });
});