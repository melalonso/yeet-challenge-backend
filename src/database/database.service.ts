import { Injectable, OnModuleDestroy, Logger, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';
import { Database } from './database.types';
import { DATABASE_DEFAULTS } from '../shared/constants/database.constants';
import { ErrorCodes } from '../common/constants/error-codes';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private db: Kysely<Database>;

  constructor(private configService: ConfigService) {
    const dialect = new PostgresDialect({
      pool: new Pool({
        host: this.configService.getOrThrow('DB_HOST'),
        port: this.configService.get('DB_PORT', DATABASE_DEFAULTS.port),
        user: this.configService.getOrThrow('DB_USER'),
        password: this.configService.getOrThrow('DB_PASSWORD'),
        database: this.configService.getOrThrow('DB_NAME'),
        max: 20,
      }),
    });

    this.db = new Kysely<Database>({
      dialect,
    });
  }

  get kysely(): Kysely<Database> {
    return this.db;
  }

  /**
   * Handle database errors with enhanced logging and consistent error transformation
   * @param error - The caught error from database operation
   * @param operation - Description of the operation that failed
   * @param context - Additional context for debugging
   * @returns Never returns, always throws an appropriate exception
   */
  handleDatabaseError(
    error: unknown,
    operation: string,
    context?: Record<string, any>,
  ): never {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;

    // Log the error with context
    this.logger.error(
      `Database operation failed: ${operation}`,
      {
        error: errorMessage,
        stack: errorStack,
        operation,
        context,
        timestamp: new Date().toISOString(),
      },
    );

    // Determine error type and create appropriate exception
    let errorCode = ErrorCodes.DATABASE_QUERY_ERROR;
    let userMessage = 'A database error occurred';

    if (errorMessage.includes('connection')) {
      errorCode = ErrorCodes.DATABASE_CONNECTION_ERROR;
      userMessage = 'Database connection failed';
    } else if (errorMessage.includes('transaction')) {
      errorCode = ErrorCodes.DATABASE_TRANSACTION_ERROR;
      userMessage = 'Database transaction failed';
    } else if (errorMessage.includes('constraint') || errorMessage.includes('duplicate key')) {
      errorCode = ErrorCodes.DATABASE_CONSTRAINT_ERROR;
      userMessage = 'Database constraint violation';
    }

    // Throw a structured exception
    throw new InternalServerErrorException({
      error: {
        code: errorCode,
        message: userMessage,
        operation,
        ...(process.env.NODE_ENV === 'development' && {
          originalError: errorMessage,
          context,
        }),
      },
    });
  }

  async onModuleDestroy() {
    await this.db.destroy();
  }
}
