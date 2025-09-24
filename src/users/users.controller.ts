import {
  Controller,
  Get,
  Post,
  HttpCode,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { UsersService } from './users.service';
import {
  AjvBody,
  AjvQuery,
  AjvParam,
} from '../common/decorators/ajv-query.decorator';
import type { UserDto } from './dtos/user.dto';
import type { UserPaginationQueryDto } from './dtos/user-pagination-query.dto';
import type { UsersListResponseDto } from './dtos/users-list-response.dto';
import type { UserDetailsDto } from './dtos/user-details.dto';
import type { CreateUserRequestDto } from './dtos/create-user-request.dto';
import { UuidSchema } from '../common/schemas/validation.schemas';
import { CreateUserRequestSchema } from './schemas/create-user-request.schema';
import { UserPaginationQuerySchema } from './schemas/user-pagination-query.schema';
import { ErrorCodes } from '../common/constants/error-codes';
import {
  DEFAULT_PAGE,
  DEFAULT_USER_LIST_LIMIT,
  DEFAULT_USER_SORT,
  DEFAULT_SORT_ORDER,
} from '../shared/constants/default-values';

@ApiTags('Users')
@Controller('v1/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({
    status: 201,
    description: 'User created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: 409,
    description: 'Username or email already exists',
  })
  async createUser(
    @AjvBody(CreateUserRequestSchema) body: CreateUserRequestDto,
  ): Promise<UserDto> {
    return this.usersService.createUser(body);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get paginated list of users' })
  @ApiResponse({
    status: 200,
    description: 'Users retrieved successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid query parameters',
  })
  async getUsers(
    @AjvQuery(UserPaginationQuerySchema) query: UserPaginationQueryDto,
  ): Promise<UsersListResponseDto> {
    const queryWithDefaults: UserPaginationQueryDto = {
      page: query.page || DEFAULT_PAGE,
      limit: query.limit || DEFAULT_USER_LIST_LIMIT,
      sort: query.sort || DEFAULT_USER_SORT,
      order: query.order || DEFAULT_SORT_ORDER,
    };
    return this.usersService.getUsers(queryWithDefaults);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiResponse({
    status: 200,
    description: 'User found',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async getUserById(
    @AjvParam({ schema: UuidSchema, paramName: 'id' }) id: string,
  ): Promise<UserDto> {
    const user = await this.usersService.getUserById(id);

    if (!user) {
      throw new NotFoundException({
        error: {
          code: ErrorCodes.USER_NOT_FOUND,
          message: `User with ID ${id} not found`,
        },
      });
    }

    return user;
  }

  @Get(':id/details')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get user details with accounts and recent transactions',
  })
  @ApiResponse({
    status: 200,
    description: 'User details retrieved successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid UUID format',
  })
  @ApiResponse({
    status: 404,
    description: 'User not found',
  })
  async getUserDetails(
    @AjvParam({ schema: UuidSchema, paramName: 'id' }) id: string,
  ): Promise<UserDetailsDto> {
    return this.usersService.getUserDetails(id);
  }
}
