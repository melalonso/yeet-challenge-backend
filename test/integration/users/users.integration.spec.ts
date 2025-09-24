import { Test } from '@nestjs/testing';
import {
  NestFastifyApplication,
  FastifyAdapter,
} from '@nestjs/platform-fastify';
import { ConfigModule } from '@nestjs/config';
import {
  PostgreSqlContainer,
  StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { v4 as uuidv4 } from 'uuid';
import { Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';

import { AppModule } from '../../../src/app.module';
import { DatabaseService } from '../../../src/database/database.service';
import type { Database } from '../../../src/database/database.types';
import type { UsersListResponseDto } from '../../../src/users/dtos/users-list-response.dto';
import { 
  retryOperation, 
  initializeDatabase, 
  cleanDatabase, 
  createTestUser 
} from '../helpers';

const TIME_OUT_TIME_MS = 120_000;
const RETRY_ATTEMPTS = 3;

jest.setTimeout(TIME_OUT_TIME_MS);

describe('UsersController (Integration)', () => {
  let app: NestFastifyApplication;
  let db: Kysely<Database>;
  let pool: Pool;
  let postgresContainer: StartedPostgreSqlContainer;

  beforeAll(async () => {
    postgresContainer = await new PostgreSqlContainer('postgres:16.1-alpine')
      .withDatabase('yeet_test')
      .withUsername('yeet_user')
      .withPassword('yeet_pass')
      .withStartupTimeout(TIME_OUT_TIME_MS)
      .start();

    // Wait a bit for the container to be fully ready
    await new Promise((resolve) => setTimeout(resolve, 2000));

    pool = new Pool({
      host: postgresContainer.getHost(),
      port: postgresContainer.getPort(),
      user: postgresContainer.getUsername(),
      password: postgresContainer.getPassword(),
      database: postgresContainer.getDatabase(),
      ssl: false,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

    db = new Kysely<Database>({
      dialect: new PostgresDialect({ pool }),
    });

    // Compile the Nest app and set the DatabaseService to use our Kysely
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        AppModule,
      ],
    })
      .overrideProvider(DatabaseService)
      .useValue({
        kysely: db,
        onModuleDestroy: async () => {
          try {
            await db.destroy();
          } catch {}
        },
      })
      .compile();

    app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
    );

    app.setGlobalPrefix('api');

    await app.init();
    await app.getHttpAdapter().getInstance().ready();

    // Init the schema
    await retryOperation(() => initializeDatabase(db), RETRY_ATTEMPTS);
  });

  afterAll(async () => {
    try {
      if (app) {
        await app?.close();
      }
    } finally {
      // destroy Kysely and Pool before stopping container
      try {
        await db?.destroy();
      } catch {}
      try {
        await pool?.end();
      } catch {}
      try {
        await postgresContainer?.stop();
      } catch {}
    }
  });

  beforeEach(async () => {
    // Clean tables in FK-safe order with retry
    await retryOperation(() => cleanDatabase(db), RETRY_ATTEMPTS);
  });


  describe('GET /api/v1/users', () => {
    it('should return empty users list when no users exist', async () => {
      // given

      // when
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users',
      });

      // then
      expect(response.statusCode).toBe(200);
      const body: UsersListResponseDto = JSON.parse(response.payload);

      expect(body.data).toEqual([]);
      expect(body.pagination).toMatchObject({
        page: 1,
        limit: 20,
        total: '0',
        pages: 0,
      });
    });

    it('should return paginated users list with default pagination', async () => {
      // given
      await Promise.all([
        createTestUser(db, {
          username: 'alice',
          email: 'alice@example.com',
          total_balance: '150.00',
        }),
        createTestUser(db, {
          username: 'bob',
          email: 'bob@example.com',
          total_balance: '200.00',
        }),
      ]);

      // when
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users',
      });

      // then
      expect(response.statusCode).toBe(200);
      const body: UsersListResponseDto = JSON.parse(response.payload);

      expect(body.data).toHaveLength(2);
      expect(body.data[0]).toMatchObject({
        id: expect.any(String),
        username: 'alice',
        email: 'alice@example.com',
        status: 'active',
        totalBalance: '150.00',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });

      expect(body.pagination).toMatchObject({
        page: 1,
        limit: 20,
        total: '2',
        pages: 1,
      });
    });

    it('should return paginated users with custom pagination parameters', async () => {
      // given
      await createTestUser(db, { username: 'alice', email: 'alice@example.com' });
      await createTestUser(db, { username: 'bob', email: 'bob@example.com' });
      await createTestUser(db, {
        username: 'charlie',
        email: 'charlie@example.com',
      });

      // when
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users?page=2&limit=2',
      });

      // then
      expect(response.statusCode).toBe(200);
      const body: UsersListResponseDto = JSON.parse(response.payload);

      expect(body.data).toHaveLength(1);
      expect(body.data[0]).toMatchObject({
        id: expect.any(String),
        username: 'charlie',
        email: 'charlie@example.com',
        status: 'active',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      expect(body.pagination).toMatchObject({
        page: 2,
        limit: 2,
        total: '3',
        pages: 2,
      });
    });

    it('should sort users by totalBalance in descending order', async () => {
      // given
      await Promise.all([
        createTestUser(db, {
          username: 'alice',
          email: 'alice@example.com',
          total_balance: '100.00',
        }),
        createTestUser(db, {
          username: 'bob',
          email: 'bob@example.com',
          total_balance: '300.00',
        }),
        createTestUser(db, {
          username: 'charlie',
          email: 'charlie@example.com',
          total_balance: '200.00',
        }),
      ]);

      // when
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users?sort=totalBalance&order=desc',
      });

      // then
      expect(response.statusCode).toBe(200);
      const body: UsersListResponseDto = JSON.parse(response.payload);

      expect(body.data).toHaveLength(3);
      const balances = body.data.map((u) => parseFloat(u.totalBalance));
      expect(balances).toEqual([300.0, 200.0, 100.0]);
    });

    it('should handle invalid query parameters gracefully', async () => {
      // given

      // when
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users?page=invalid&limit=invalid',
      });

      // then
      // Validation should return 400 for invalid query parameters
      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
        },
      });
    });
  });

  describe('GET /api/v1/users/:id', () => {
    it('should return user by ID', async () => {
      // given
      const user = await createTestUser(db, {
        username: 'testuser',
        email: 'test@example.com',
      });

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${user.id}`,
      });

      // then
      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.payload);

      expect(body).toMatchObject({
        id: user.id,
        username: user.username,
        email: user.email,
        status: user.status,
        totalBalance: user.total_balance,
      });
    });

    it('should return 404 for non-existent user', async () => {
      // given
      const nonExistentId = uuidv4();

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${nonExistentId}`,
      });

      // then
      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'USER_NOT_FOUND',
          message: `User with ID ${nonExistentId} not found`,
        },
      });
    });

    it('should return 400 for invalid UUID format', async () => {
      // given

      // when
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users/invalid-uuid',
      });

      // then
      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
        },
      });
    });
  });

  describe('POST /api/v1/users', () => {
    it('should create a new user successfully', async () => {
      // given
      const createUserData = {
        username: 'newuser',
        email: 'newuser@example.com',
        status: 'active',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.payload);

      expect(body).toMatchObject({
        id: expect.any(String),
        username: 'newuser',
        email: 'newuser@example.com',
        status: 'active',
        totalBalance: '0.00',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });

      // Verify user was actually created in database
      const dbUser = await db
        .selectFrom('users')
        .selectAll()
        .where('id', '=', body.id)
        .executeTakeFirst();

      expect(dbUser).toBeTruthy();
      expect(dbUser!.username).toBe('newuser');
      expect(dbUser!.email).toBe('newuser@example.com');
    });

    it('should create user with default status when not provided', async () => {
      // given
      const createUserData = {
        username: 'defaultuser',
        email: 'defaultuser@example.com',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.payload);

      expect(body.status).toBe('active'); // Default status
    });

    it('should return 400 for invalid username format', async () => {
      // given
      const createUserData = {
        username: 'invalid username!', // Contains spaces and special chars
        email: 'test@example.com',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
        },
      });
    });

    it('should return 400 for invalid email format', async () => {
      // given
      const createUserData = {
        username: 'validuser',
        email: 'invalid-email', // Not a valid email
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
        },
      });
    });

    it('should return 400 for missing required fields', async () => {
      // given
      const createUserData = {
        email: 'test@example.com',
        // Missing username
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
        },
      });
    });

    it('should return 400 for username too short', async () => {
      // given
      const createUserData = {
        username: 'ab', // Too short (minimum 3 chars)
        email: 'test@example.com',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
        },
      });
    });

    it('should return 400 for username too long', async () => {
      // given
      const createUserData = {
        username: 'a'.repeat(51), // Too long (maximum 50 chars)
        email: 'test@example.com',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
        },
      });
    });

    it('should return 400 for invalid status', async () => {
      // given
      const createUserData = {
        username: 'testuser',
        email: 'test@example.com',
        status: 'invalid-status',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
        },
      });
    });

    it('should return 409 when username already exists', async () => {
      // given
      await createTestUser(db, {
        username: 'existinguser',
        email: 'existing@example.com',
      });

      const createUserData = {
        username: 'existinguser',
        email: 'different@example.com',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(409);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'User with this username already exists',
        },
      });
    });

    it('should return 409 when email already exists', async () => {
      // given
      await createTestUser(db, {
        username: 'existinguser',
        email: 'existing@example.com',
      });

      const createUserData = {
        username: 'differentuser',
        email: 'existing@example.com',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(409);
      const body = JSON.parse(response.payload);
      expect(body).toMatchObject({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'User with this email already exists',
        },
      });
    });

    it('should allow valid username with underscores and hyphens', async () => {
      // given
      const createUserData = {
        username: 'test_user-123',
        email: 'test@example.com',
        status: 'active',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users',
        payload: createUserData,
      });

      // then
      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.payload);
      expect(body.username).toBe('test_user-123');
    });

    it('should create users with different statuses', async () => {
      // Test creating users with different valid statuses
      const statuses = ['active', 'suspended', 'inactive'];

      for (const status of statuses) {
        const createUserData = {
          username: `user_${status}`,
          email: `user_${status}@example.com`,
          status,
        };

        const response = await app.inject({
          method: 'POST',
          url: '/api/v1/users',
          payload: createUserData,
        });

        expect(response.statusCode).toBe(201);
        const body = JSON.parse(response.payload);
        expect(body.status).toBe(status);
      }
    });
  });
});
