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
import type { AccountDto } from '../../../src/accounts/dtos/account.dto';
import type { CreateAccountRequestDto } from '../../../src/accounts/dtos/create-account-request.dto';
import type { AccountsListResponseDto } from '../../../src/accounts/dtos/accounts-list-response.dto';
import {
  retryOperation,
  initializeDatabase,
  cleanDatabase,
  createTestUser,
  createTestAccount,
} from '../helpers';

const TIME_OUT_TIME_MS = 120_000;
const RETRY_ATTEMPTS = 3;

jest.setTimeout(TIME_OUT_TIME_MS);

describe('AccountsController (Integration)', () => {
  let app: NestFastifyApplication;
  let db: Kysely<Database>;
  let pool: Pool;
  let postgresContainer: StartedPostgreSqlContainer;
  let testUserId: string;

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

    // Create a test user for all account tests
    const testUser = await createTestUser(db, {
      username: 'account_test_user',
      email: 'account_test@example.com',
    });
    testUserId = testUser.id;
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
    // Clean tables in FK-safe order
    await retryOperation(() => cleanDatabase(db), RETRY_ATTEMPTS);
    // Recreate the test user for each test
    await createTestUser(db, {
      id: testUserId,
      username: 'account_test_user',
      email: 'account_test@example.com',
    });
  });

  describe('POST /api/v1/users/:userId/accounts', () => {
    it('should create a new account successfully', async () => {
      // given
      const createAccountDto: CreateAccountRequestDto = {
        accountName: 'Test Savings Account',
        accountType: 'savings',
        currency: 'USD',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: `/api/v1/users/${testUserId}/accounts`,
        payload: createAccountDto,
      });

      // then
      expect(response.statusCode).toBe(201);

      const account: AccountDto = JSON.parse(response.payload);
      expect(account).toMatchObject({
        userId: testUserId,
        accountName: 'Test Savings Account',
        accountType: 'savings',
        currency: 'USD',
        balance: '0.00',
        status: 'active',
        isDefault: false, // TODO: shouldn't the first account be true?
      });
      expect(account.id).toBeDefined();
      expect(account.createdAt).toBeDefined();
      expect(account.updatedAt).toBeDefined();
    });

    it('should return 400 for invalid user ID format', async () => {
      // given
      const createAccountDto: CreateAccountRequestDto = {
        accountName: 'Test Account',
        accountType: 'main',
        currency: 'USD',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/users/invalid-uuid/accounts',
        payload: createAccountDto,
      });

      // then
      expect(response.statusCode).toBe(400);

      const error = JSON.parse(response.payload);
      expect(error.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 404 for non-existent user', async () => {
      // given
      const nonExistentUserId = uuidv4();
      const createAccountDto: CreateAccountRequestDto = {
        accountName: 'Test Account',
        accountType: 'main',
        currency: 'USD',
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: `/api/v1/users/${nonExistentUserId}/accounts`,
        payload: createAccountDto,
      });

      // then
      expect(response.statusCode).toBe(404);
    });

    it('should validate required fields', async () => {
      // given
      const incompleteDto = {
        accountName: 'Test Account',
        // Missing accountType and currency
      };

      // when
      const response = await app.inject({
        method: 'POST',
        url: `/api/v1/users/${testUserId}/accounts`,
        payload: incompleteDto,
      });

      // then
      // Validation should catch missing required fields and return 400
      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/v1/users/:userId/accounts', () => {
    it('should return empty accounts list when user has no accounts', async () => {
      // given

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${testUserId}/accounts`,
      });

      // then
      expect(response.statusCode).toBe(200);
      const body: AccountsListResponseDto = JSON.parse(response.payload);

      expect(body.data).toEqual([]);
    });

    it('should return all accounts for a user', async () => {
      // given
      await Promise.all([
        createTestAccount(db, testUserId, {
          account_name: 'Primary Account',
          account_type: 'main',
          currency: 'USD',
          is_default: true,
          balance: '150.00',
        }),
        createTestAccount(db, testUserId, {
          account_name: 'Savings Account',
          account_type: 'savings',
          currency: 'USD',
          is_default: false,
          balance: '200.50',
        }),
      ]);

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${testUserId}/accounts`,
      });

      // then
      expect(response.statusCode).toBe(200);

      const accountsList: AccountsListResponseDto = JSON.parse(
        response.payload,
      );
      expect(accountsList.data).toHaveLength(2);

      expect(accountsList.data[0]).toMatchObject({
        id: expect.any(String),
        userId: testUserId,
        accountName: 'Primary Account',
        accountType: 'main',
        currency: 'USD',
        balance: '150.00',
        status: 'active',
        isDefault: true,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });

      expect(accountsList.data[1]).toMatchObject({
        id: expect.any(String),
        userId: testUserId,
        accountName: 'Savings Account',
        accountType: 'savings',
        currency: 'USD',
        balance: '200.50',
        status: 'active',
        isDefault: false,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('should handle pagination parameters', async () => {
      // given
      // Create accounts in order (they'll be returned in reverse created_at order)
      await createTestAccount(db, testUserId, { account_name: 'Account 1' });
      await createTestAccount(db, testUserId, { account_name: 'Account 2' });
      await createTestAccount(db, testUserId, { account_name: 'Account 3' });

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${testUserId}/accounts?page=2&limit=2`,
      });

      // then
      expect(response.statusCode).toBe(200);

      const accountsList: AccountsListResponseDto = JSON.parse(
        response.payload,
      );
      expect(accountsList.data).toHaveLength(1);
      // The service orders by created_at desc, so Account 3 is first, Account 2 second, Account 1 third
      // Page 2 with limit 2 means we skip the first 2 and get the 3rd (Account 1)
      expect(accountsList.data[0]).toMatchObject({
        id: expect.any(String),
        accountName: 'Account 1',
      });
    });

    it('should return 400 for invalid user ID format', async () => {
      // given

      // when
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users/invalid-uuid/accounts',
      });

      // then
      expect(response.statusCode).toBe(400);

      const error = JSON.parse(response.payload);
      expect(error.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 404 for non-existent user', async () => {
      // given
      const nonExistentUserId = uuidv4();

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${nonExistentUserId}/accounts`,
      });

      // then
      expect(response.statusCode).toBe(404);
    });
  });

  describe('GET /api/v1/accounts/:accountId', () => {
    it('should return account by ID', async () => {
      // given
      const account = await createTestAccount(db, testUserId, {
        account_name: 'Test Account',
        account_type: 'main',
        currency: 'USD',
        balance: '150.50',
      });

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/accounts/${account.id}`,
      });

      // then
      expect(response.statusCode).toBe(200);

      const responseAccount: AccountDto = JSON.parse(response.payload);
      expect(responseAccount).toMatchObject({
        id: account.id,
        userId: testUserId,
        accountName: 'Test Account',
        accountType: 'main',
        currency: 'USD',
        balance: '150.50',
        status: 'active',
      });
    });

    it('should return 400 for invalid account ID format', async () => {
      // given

      // when
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/accounts/invalid-uuid',
      });

      // then
      expect(response.statusCode).toBe(400);

      const error = JSON.parse(response.payload);
      expect(error.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 404 for non-existent account', async () => {
      // given
      const nonExistentAccountId = uuidv4();

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/accounts/${nonExistentAccountId}`,
      });

      // then
      expect(response.statusCode).toBe(404);

      const error = JSON.parse(response.payload);
      expect(error.error.code).toBe('ACCOUNT_NOT_FOUND');
    });
  });
});
