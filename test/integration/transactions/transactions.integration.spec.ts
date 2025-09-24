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
import type { TransactionDto } from '../../../src/transactions/dtos/transaction.dto';
import type { CreateTransactionRequestDto } from '../../../src/transactions/dtos/create-transaction-request.dto';
import type { TransactionsListResponseDto } from '../../../src/transactions/dtos/transactions-list-response.dto';
import { TransactionType } from '../../../src/transactions/enums/transaction-type.enum';
import {
  retryOperation,
  initializeDatabase,
  cleanDatabase,
  createTestUser,
  createTestAccount,
  createTestTransaction,
} from '../helpers';

const TIME_OUT_TIME_MS = 120_000;
const RETRY_ATTEMPTS = 3;

jest.setTimeout(TIME_OUT_TIME_MS);

describe('TransactionsController (Integration)', () => {
  let app: NestFastifyApplication;
  let db: Kysely<Database>;
  let pool: Pool;
  let postgresContainer: StartedPostgreSqlContainer;
  let testUserId: string;
  let testAccountId: string;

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

    // Create a test user and account for all transaction tests
    const testUser = await createTestUser(db, {
      username: 'transaction_test_user',
      email: 'transaction_test@example.com',
    });
    testUserId = testUser.id;

    const testAccount = await createTestAccount(db, testUserId, {
      account_name: 'Transaction Test Account',
      account_type: 'main',
      currency: 'USD',
      balance: '1000.00',
    });
    testAccountId = testAccount.id;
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
    // Clean tables
    await retryOperation(() => cleanDatabase(db), RETRY_ATTEMPTS);
    // Recreate the test user and account for each test
    await createTestUser(db, {
      id: testUserId,
      username: 'transaction_test_user',
      email: 'transaction_test@example.com',
    });
    await createTestAccount(db, testUserId, {
      id: testAccountId,
      account_name: 'Transaction Test Account',
      account_type: 'main',
      currency: 'USD',
      balance: '1000.00',
    });
  });

  describe('PUT /api/v1/transactions/:txId', () => {
    it('should create a new transaction successfully', async () => {
      // given
      const txId = uuidv4();
      const createTransactionDto: CreateTransactionRequestDto = {
        accountId: testAccountId,
        type: TransactionType.DEPOSIT,
        amount: '100.00',
        description: 'Test deposit',
        externalRef: 'ext_123',
      };

      // when
      const response = await app.inject({
        method: 'PUT',
        url: `/api/v1/transactions/${txId}`,
        payload: createTransactionDto,
      });

      // then
      expect(response.statusCode).toBe(201); // Created

      const transaction: TransactionDto = JSON.parse(response.payload);
      expect(transaction).toMatchObject({
        id: txId,
        accountId: testAccountId,
        userId: testUserId,
        type: TransactionType.DEPOSIT,
        direction: 1,
        amount: '100.00',
        description: 'Test deposit',
        externalRef: 'ext_123',
      });
      expect(transaction.balanceBefore).toBeDefined();
      expect(transaction.balanceAfter).toBeDefined();
      expect(transaction.createdAt).toBeDefined();
    });

    it('should return existing transaction if txId already exists (idempotent)', async () => {
      // given
      const txId = uuidv4();
      const createTransactionDto: CreateTransactionRequestDto = {
        accountId: testAccountId,
        type: TransactionType.DEPOSIT,
        amount: '100.00',
        description: 'Test deposit',
      };

      // Create transaction first time
      await app.inject({
        method: 'PUT',
        url: `/api/v1/transactions/${txId}`,
        payload: createTransactionDto,
      });

      // when - Create same transaction again
      const response = await app.inject({
        method: 'PUT',
        url: `/api/v1/transactions/${txId}`,
        payload: createTransactionDto,
      });

      // then
      expect(response.statusCode).toBe(200); // OK

      const transaction: TransactionDto = JSON.parse(response.payload);
      expect(transaction.id).toBe(txId);
      expect(transaction.amount).toBe('100.00');
    });

    it('should return 400 for invalid transaction ID format', async () => {
      // given
      const createTransactionDto: CreateTransactionRequestDto = {
        accountId: testAccountId,
        type: TransactionType.DEPOSIT,
        amount: '100.00',
      };

      // when
      const response = await app.inject({
        method: 'PUT',
        url: '/api/v1/transactions/invalid-uuid',
        payload: createTransactionDto,
      });

      // then
      expect(response.statusCode).toBe(400);

      const error = JSON.parse(response.payload);
      expect(error.error.code).toBe('VALIDATION_ERROR');
    });

    it('should return 404 for non-existent account', async () => {
      // given
      const txId = uuidv4();
      const nonExistentAccountId = uuidv4();
      const createTransactionDto: CreateTransactionRequestDto = {
        accountId: nonExistentAccountId,
        type: TransactionType.DEPOSIT,
        amount: '100.00',
      };

      // when
      const response = await app.inject({
        method: 'PUT',
        url: `/api/v1/transactions/${txId}`,
        payload: createTransactionDto,
      });

      // then
      expect(response.statusCode).toBe(404);
    });

    it('should handle withdrawal transaction', async () => {
      // given
      const txId = uuidv4();
      const createTransactionDto: CreateTransactionRequestDto = {
        accountId: testAccountId,
        type: TransactionType.WITHDRAWAL,
        amount: '50.00',
        description: 'Test withdrawal',
      };

      // when
      const response = await app.inject({
        method: 'PUT',
        url: `/api/v1/transactions/${txId}`,
        payload: createTransactionDto,
      });

      // then
      expect(response.statusCode).toBe(201);

      const transaction: TransactionDto = JSON.parse(response.payload);
      expect(transaction).toMatchObject({
        id: txId,
        type: TransactionType.WITHDRAWAL,
        direction: -1,
        amount: '50.00',
      });
    });
  });

  describe('GET /api/v1/accounts/:accountId/transactions', () => {
    it('should return empty transactions list when account has no transactions', async () => {
      // given

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/accounts/${testAccountId}/transactions`,
      });

      // then
      expect(response.statusCode).toBe(200);
      const body: TransactionsListResponseDto = JSON.parse(response.payload);

      expect(body.data).toEqual([]);
      expect(body.pagination).toMatchObject({
        page: 1,
        limit: 50,
        total: '0',
        pages: 0,
      });
    });

    it('should return all transactions for an account', async () => {
      // given
      await Promise.all([
        createTestTransaction(db, testAccountId, testUserId, {
          type: TransactionType.DEPOSIT,
          amount: '100.00',
          description: 'Test deposit 1',
        }),
        createTestTransaction(db, testAccountId, testUserId, {
          type: TransactionType.WITHDRAWAL,
          amount: '50.00',
          description: 'Test withdrawal 1',
        }),
      ]);

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/accounts/${testAccountId}/transactions`,
      });

      // then
      expect(response.statusCode).toBe(200);

      const transactionsList: TransactionsListResponseDto = JSON.parse(
        response.payload,
      );
      expect(transactionsList.data).toHaveLength(2);

      expect(transactionsList.data[0]).toMatchObject({
        id: expect.any(String),
        accountId: testAccountId,
        userId: testUserId,
        type: expect.any(String),
        direction: expect.any(Number),
        amount: expect.any(String),
        balanceBefore: expect.any(String),
        balanceAfter: expect.any(String),
        createdAt: expect.any(String),
      });

      expect(transactionsList.pagination).toMatchObject({
        page: 1,
        limit: 50,
        total: '2',
        pages: 1,
      });
    });

    it('should handle pagination parameters', async () => {
      // given
      await createTestTransaction(db, testAccountId, testUserId, {
        description: 'Transaction 1',
      });
      await createTestTransaction(db, testAccountId, testUserId, {
        description: 'Transaction 2',
      });
      await createTestTransaction(db, testAccountId, testUserId, {
        description: 'Transaction 3',
      });

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/accounts/${testAccountId}/transactions?page=2&limit=2`,
      });

      // then
      expect(response.statusCode).toBe(200);

      const transactionsList: TransactionsListResponseDto = JSON.parse(
        response.payload,
      );
      expect(transactionsList.data).toHaveLength(1);
      expect(transactionsList.pagination).toMatchObject({
        page: 2,
        limit: 2,
        total: '3',
        pages: 2,
      });
    });

    it('should filter transactions by type', async () => {
      // given
      await createTestTransaction(db, testAccountId, testUserId, {
        type: TransactionType.DEPOSIT,
        description: 'Deposit transaction',
      });
      await createTestTransaction(db, testAccountId, testUserId, {
        type: TransactionType.WITHDRAWAL,
        description: 'Withdrawal transaction',
      });

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/accounts/${testAccountId}/transactions?type=${TransactionType.DEPOSIT}`,
      });

      // then
      expect(response.statusCode).toBe(200);

      const transactionsList: TransactionsListResponseDto = JSON.parse(
        response.payload,
      );
      expect(transactionsList.data).toHaveLength(1);
      expect(transactionsList.data[0].type).toBe(TransactionType.DEPOSIT);
    });

    it('should return 400 for invalid account ID format', async () => {
      // given

      // when
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/accounts/invalid-uuid/transactions',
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
        url: `/api/v1/accounts/${nonExistentAccountId}/transactions`,
      });

      // then
      expect(response.statusCode).toBe(404);
    });
  });

  describe('GET /api/v1/users/:userId/transactions', () => {
    it('should return empty transactions list when user has no transactions', async () => {
      // given

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${testUserId}/transactions`,
      });

      // then
      expect(response.statusCode).toBe(200);
      const body: TransactionsListResponseDto = JSON.parse(response.payload);

      expect(body.data).toEqual([]);
      expect(body.pagination).toMatchObject({
        page: 1,
        limit: 50,
        total: '0',
        pages: 0,
      });
    });

    it('should return all transactions for a user', async () => {
      // given
      await Promise.all([
        createTestTransaction(db, testAccountId, testUserId, {
          type: TransactionType.DEPOSIT,
          amount: '100.00',
          description: 'User deposit 1',
        }),
        createTestTransaction(db, testAccountId, testUserId, {
          type: TransactionType.WAGER,
          amount: '25.00',
          description: 'User wager 1',
        }),
      ]);

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${testUserId}/transactions`,
      });

      // then
      expect(response.statusCode).toBe(200);

      const transactionsList: TransactionsListResponseDto = JSON.parse(
        response.payload,
      );
      expect(transactionsList.data).toHaveLength(2);

      expect(transactionsList.data[0]).toMatchObject({
        id: expect.any(String),
        accountId: testAccountId,
        userId: testUserId,
        type: expect.any(String),
        direction: expect.any(Number),
        amount: expect.any(String),
        createdAt: expect.any(String),
      });

      expect(transactionsList.pagination).toMatchObject({
        page: 1,
        limit: 50,
        total: '2',
        pages: 1,
      });
    });

    it('should handle pagination parameters for user transactions', async () => {
      // given
      await createTestTransaction(db, testAccountId, testUserId, {
        description: 'User Transaction 1',
      });
      await createTestTransaction(db, testAccountId, testUserId, {
        description: 'User Transaction 2',
      });
      await createTestTransaction(db, testAccountId, testUserId, {
        description: 'User Transaction 3',
      });

      // when
      const response = await app.inject({
        method: 'GET',
        url: `/api/v1/users/${testUserId}/transactions?page=1&limit=2`,
      });

      // then
      expect(response.statusCode).toBe(200);

      const transactionsList: TransactionsListResponseDto = JSON.parse(
        response.payload,
      );
      expect(transactionsList.data).toHaveLength(2);
      expect(transactionsList.pagination).toMatchObject({
        page: 1,
        limit: 2,
        total: '3',
        pages: 2,
      });
    });

    it('should return 400 for invalid user ID format', async () => {
      // given

      // when
      const response = await app.inject({
        method: 'GET',
        url: '/api/v1/users/invalid-uuid/transactions',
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
        url: `/api/v1/users/${nonExistentUserId}/transactions`,
      });

      // then
      expect(response.statusCode).toBe(404);
    });
  });
});
