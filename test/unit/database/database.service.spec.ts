import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { InternalServerErrorException } from '@nestjs/common';
import { DatabaseService } from '../../../src/database/database.service';
import { ErrorCodes } from '../../../src/common/constants/error-codes';

describe('DatabaseService', () => {
  let service: DatabaseService;
  let mockConfigService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    mockConfigService = {
      getOrThrow: jest.fn((key: string) => {
        const mockConfig = {
          DB_HOST: 'localhost',
          DB_USER: 'test',
          DB_PASSWORD: 'test',
          DB_NAME: 'test',
        };
        return mockConfig[key];
      }),
      get: jest.fn((key: string, defaultValue: any) => defaultValue),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DatabaseService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<DatabaseService>(DatabaseService);
  });

  describe('handleDatabaseError', () => {
    it('should handle connection errors', () => {
      const error = new Error('connection timeout');
      
      expect(() => 
        service.handleDatabaseError(error, 'test connection', { userId: '123' })
      ).toThrow(InternalServerErrorException);

      try {
        service.handleDatabaseError(error, 'test connection', { userId: '123' });
      } catch (exception) {
        expect(exception.response.error.code).toBe(ErrorCodes.DATABASE_CONNECTION_ERROR);
        expect(exception.response.error.message).toBe('Database connection failed');
        expect(exception.response.error.operation).toBe('test connection');
      }
    });

    it('should handle transaction errors', () => {
      const error = new Error('transaction rollback');
      
      expect(() => 
        service.handleDatabaseError(error, 'test transaction')
      ).toThrow(InternalServerErrorException);

      try {
        service.handleDatabaseError(error, 'test transaction');
      } catch (exception) {
        expect(exception.response.error.code).toBe(ErrorCodes.DATABASE_TRANSACTION_ERROR);
        expect(exception.response.error.message).toBe('Database transaction failed');
      }
    });

    it('should handle constraint errors', () => {
      const error = new Error('duplicate key constraint violation');
      
      expect(() => 
        service.handleDatabaseError(error, 'insert record')
      ).toThrow(InternalServerErrorException);

      try {
        service.handleDatabaseError(error, 'insert record');
      } catch (exception) {
        expect(exception.response.error.code).toBe(ErrorCodes.DATABASE_CONSTRAINT_ERROR);
        expect(exception.response.error.message).toBe('Database constraint violation');
      }
    });

    it('should handle generic database errors', () => {
      const error = new Error('some database error');
      
      expect(() => 
        service.handleDatabaseError(error, 'generic operation')
      ).toThrow(InternalServerErrorException);

      try {
        service.handleDatabaseError(error, 'generic operation');
      } catch (exception) {
        expect(exception.response.error.code).toBe(ErrorCodes.DATABASE_QUERY_ERROR);
        expect(exception.response.error.message).toBe('A database error occurred');
      }
    });

    it('should handle non-Error objects', () => {
      const error = 'string error';
      
      expect(() => 
        service.handleDatabaseError(error, 'string operation')
      ).toThrow(InternalServerErrorException);

      try {
        service.handleDatabaseError(error, 'string operation');
      } catch (exception) {
        expect(exception.response.error.code).toBe(ErrorCodes.DATABASE_QUERY_ERROR);
      }
    });

    it('should include original error and context in development mode', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const error = new Error('test error');
      const context = { userId: '123', action: 'test' };
      
      try {
        service.handleDatabaseError(error, 'test operation', context);
      } catch (exception) {
        expect(exception.response.error.originalError).toBe('test error');
        expect(exception.response.error.context).toEqual(context);
      } finally {
        process.env.NODE_ENV = originalEnv;
      }
    });
  });
});