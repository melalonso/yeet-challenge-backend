# Yeet Challenge Backend API

A high-performance wallet service backend API built with NestJS, Fastify, and PostgreSQL for managing users, accounts and transactions in a casino environment.

## 🏗️ Architecture

### Technology Stack
- **Runtime**: Node.js 20+ with TypeScript
- **Framework**: NestJS with Fastify adapter
- **Database**: PostgreSQL 15
- **Query Builder**: Kysely (type-safe SQL builder)
- **Validation**: AJV (JSON Schema validation)
- **Documentation**: Swagger/OpenAPI
- **Containerization**: Docker & Docker Compose

### Database Schema

#### Users Table
```sql
users (
  id UUID PRIMARY KEY,
  username VARCHAR(50) UNIQUE,
  email VARCHAR(255) UNIQUE,
  status VARCHAR(20) DEFAULT 'active', -- 'active', 'suspended', 'inactive'
  total_balance DECIMAL(15,2) DEFAULT 0.00, -- Calculated from all active accounts
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
)
```

#### Accounts Table (Multi-account support)
```sql
accounts (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  account_name VARCHAR(100),
  account_type VARCHAR(30), -- 'main', 'bonus', 'promotional'
  currency VARCHAR(3),      -- 'USD', 'EUR', 'GBP'
  balance DECIMAL(15,2),
  status VARCHAR(20) DEFAULT 'active', -- 'active', 'suspended', 'closed'
  is_default BOOLEAN DEFAULT false, -- Only one default account per user
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(user_id, account_type, currency)
)
```

#### Transactions Table
```sql
transactions (
  id UUID PRIMARY KEY,        -- Used as idempotency key
  account_id UUID REFERENCES accounts(id),
  user_id UUID REFERENCES users(id), -- For efficient user-based queries
  type VARCHAR(20),          -- 'deposit', 'withdrawal', 'wager', 'payout', 'bonus', 'adjustment', 'refund', 'fee', 'transfer'
  direction SMALLINT,        -- 1 (positive/credit) or -1 (negative/debit)
  amount DECIMAL(15,2),
  balance_before DECIMAL(15,2),
  balance_after DECIMAL(15,2),
  description TEXT,
  external_ref TEXT,         -- Optional external reference
  created_at TIMESTAMP WITH TIME ZONE
)
```

## 🚀 API Endpoints

### User Management
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users` - List users with pagination and sorting
- `GET /api/v1/users/:id` - Get user details
- `GET /api/v1/users/:id/details` - Get comprehensive user details with accounts and transactions

### Account Management
- `POST /api/v1/users/:userId/accounts` - Create new account
- `GET /api/v1/users/:userId/accounts` - Get all user accounts
- `GET /api/v1/accounts/:accountId` - Get account details

### Transaction Operations
- `PUT /api/v1/transactions/:txId` - Create transaction (idempotent)
- `GET /api/v1/accounts/:accountId/transactions` - Get transaction history

### API Features
- ✅ **Idempotent transactions** using transaction ID as idempotency key
- ✅ **Atomic operations** with database transactions
- ✅ **Comprehensive validation** with AJV JSON Schema
- ✅ **Repository pattern** with clean architecture separation
- ✅ **Pagination and filtering** for all list endpoints
- ✅ **Proper error handling** with structured error responses
- ✅ **Multi-account support** with default account handling
- ✅ **Transaction direction tracking** for balance calculations
- ✅ **Automatic total balance calculation** via database triggers
- ✅ **Swagger documentation** at `/docs`

## 🛠️ Development Setup

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (if running locally)

### Quick Start with Docker

1. **Clone and setup**
   ```bash
   git clone <repository-url>
   cd yeet-challenge-backend
   cp .env.example .env
   ```

2. **Start services**
   ```bash
   docker compose up --build
   ```

3. **Seed database**
   ```bash
   docker compose exec api npm run db:seed
   ```

4. **Access the API**
   - API: http://localhost:3000
   - Documentation: http://localhost:3000/docs
   - Database: localhost:5432

### Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start PostgreSQL**
   ```bash
   docker-compose up postgres -d
   ```

3. **Run seed**
   ```bash
   npm run db:seed
   ```

4. **Start development server**
   ```bash
   npm run start:dev
   ```

## 📊 Sample Data

The seed script generates:
- **150 users** with varied statuses (active, suspended, inactive)
- **200+ accounts** across different types (main, bonus, promotional) and currencies (USD, EUR, GBP)
- **1000+ transactions** with realistic history spanning 90 days
- **Balanced transaction types** including deposits, withdrawals, wagers, payouts, bonuses, adjustments, refunds, fees, and transfers
- **Proper account defaults** with one default account per user

## 🔧 Configuration

### Environment Variables
```bash
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=yeet_user
DB_PASSWORD=yeet_pass
DB_NAME=yeet_casino

# Application
NODE_ENV=development
PORT=3000
LOG_LEVEL=info
```

## 🧪 Testing

```bash
# Unit tests
npm run test

# Integration tests
npm run test:integration

# Test coverage
npm run test:cov
```

## 📖 API Examples

### Create User
```bash
curl -X POST http://localhost:3000/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com",
    "status": "active"
  }'
```

### Create Account
```bash
curl -X POST http://localhost:3000/api/v1/users/{userId}/accounts \
  -H "Content-Type: application/json" \
  -d '{
    "accountName": "Main Wallet",
    "accountType": "main",
    "currency": "USD"
  }'
```

### Create Transaction
```bash
curl -X PUT http://localhost:3000/api/v1/transactions/{transactionId} \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "{accountId}",
    "type": "deposit",
    "amount": "100.00",
    "description": "Deposit from bank",
    "externalRef": "bank_tx_12345"
  }'
```

### Get Transactions
```bash
curl "http://localhost:3000/api/v1/accounts/{accountId}/transactions?page=1&limit=10&type=deposit"
```

### Get User Details
```bash
curl "http://localhost:3000/api/v1/users/{userId}/details"
```

## 🏗️ Architecture Patterns

### Repository Pattern Implementation
The codebase follows clean architecture principles with clear separation of concerns:

#### Layer Structure
- **Controllers**: Handle HTTP requests and responses
- **Services**: Contain business logic and orchestration  
- **Repositories**: Handle all data access operations
- **Mappers**: Transform between database models and DTOs
- **Utilities**: Provide reusable helper functions

#### Key Benefits
- **Testability**: Easy to mock dependencies for unit testing
- **Maintainability**: Clear separation makes code easier to understand and modify
- **Flexibility**: Can easily swap data sources without affecting business logic
- **Type Safety**: Strong TypeScript interfaces ensure compile-time error detection

#### Implementation Details
```typescript
// Repository interface defines contract
interface IUsersRepository {
  findUserById(userId: string): Promise<User | null>;
  createUser(data: CreateUserData): Promise<User>;
  // ... other methods
}

// Service depends on interface, not implementation
class UsersService {
  constructor(private usersRepository: IUsersRepository) {}
  
  async getUserById(userId: string): Promise<UserDto | null> {
    const user = await this.usersRepository.findUserById(userId);
    return user ? UserMapper.toDto(user) : null;
  }
}
```

### Transaction Management
- **Atomic Operations**: All database operations use transactions to ensure consistency
- **Idempotency**: Transactions use provided IDs to prevent duplicate processing
- **Balance Tracking**: Every transaction records before/after balances for audit trails
- **Direction Tracking**: Explicit direction field (+1/-1) for balance calculations

#### Transaction Types
```typescript
enum TransactionType {
  DEPOSIT = 'deposit',       // Money coming into account
  WITHDRAWAL = 'withdrawal', // Money leaving account
  WAGER = 'wager',          // Casino bet placed
  PAYOUT = 'payout',        // Casino win payout
  BONUS = 'bonus',          // Promotional bonus
  ADJUSTMENT = 'adjustment', // Manual balance correction
  REFUND = 'refund',        // Refund transaction
  FEE = 'fee',              // Service fee
  TRANSFER = 'transfer',    // Account-to-account transfer
}

// Credit transactions (positive direction +1)
CREDIT_TYPES = ['deposit', 'payout', 'bonus', 'adjustment', 'refund', 'transfer']

// Debit transactions (negative direction -1)  
DEBIT_TYPES = ['withdrawal', 'wager', 'fee']
```

#### Account Status Values
```typescript
enum AccountStatus {
  ACTIVE = 'active',       // Account can be used
  SUSPENDED = 'suspended', // Temporarily disabled
  CLOSED = 'closed',       // Permanently closed
}
```

#### User Status Values
```typescript
enum UserStatus {
  ACTIVE = 'active',       // User can access all features
  SUSPENDED = 'suspended', // User access restricted
  INACTIVE = 'inactive',   // User account disabled
}
```

### Monetary Precision Strategy
Our casino wallet system implements good practices for financial calculations:

#### **Application Logic (Decimal.js)**
- **Precise Calculations**: All monetary operations use [Decimal.js](https://mikemcl.github.io/decimal.js/) for exact arithmetic
- **No Floating Point**: Eliminates JavaScript's floating-point precision issues (e.g., `0.1 + 0.2 ≠ 0.3`)
- **Type Safety**: String-based amounts throughout the application flow

```typescript
// Example: Precise balance calculation
const newBalance = DecimalUtils.calculateNewBalance(
  "1000.00",    // Current balance as string
  "123.45",     // Transaction amount as string  
  direction     // +1 for credit, -1 for debit
);
// Returns: "1123.45" or "876.55" with exact precision
```

#### **Data Storage (PostgreSQL DECIMAL)**
- **Database Precision**: `DECIMAL(15,2)` columns for exact storage (no `FLOAT/DOUBLE`)
- **Constraint Validation**: Database-level checks prevent invalid monetary states
- **Atomic Operations**: PostgreSQL handles balance updates with transaction safety
- **Trigger Calculations**: User total balance computed via SQL `SUM()` operations. For simplicity, currency exchange was not considered.

```sql
-- Example: Database-level balance calculation
UPDATE users 
SET total_balance = (
  SELECT COALESCE(SUM(balance::DECIMAL), 0.00)
  FROM accounts 
  WHERE user_id = $1 AND status = 'active'
);
```

#### **API Communication (JSON Strings)**
- **String Transport**: All monetary values transmitted as strings in API responses
- **No JSON Numbers**: Avoids JavaScript's automatic floating-point conversion
- **Client Safety**: Frontend receives exact decimal representations
- **Validation**: Input amounts validated as valid decimal strings

```json
{
  "amount": "123.45",
  "balance": "1876.55",
  "transactions": [
    { "amount": "50.00", "balance_after": "1926.55" }
  ]
}
```

#### **Benefits of This Approach**
- ✅ **Exact Precision**: No rounding errors in financial calculations
- ✅ **Audit Compliance**: Exact balance tracking for regulatory requirements  
- ✅ **Performance**: Database handles complex aggregations efficiently
- ✅ **Scalability**: String transport prevents client-side precision loss
- ✅ **Type Safety**: Strong typing prevents accidental numeric operations

### Validation Strategy
- **AJV Schema Validation**: Fast JSON schema validation at API boundaries
- **Database Constraints**: Additional validation at the database level
- **Business Logic Validation**: Service-level validation for complex rules
- **Type Safety**: TypeScript provides compile-time validation
- **Decimal Validation**: Monetary amounts validated as precise decimal strings

## 🏛️ Design Decisions

### Database Design
- **Multi-account architecture** allows users to have separate wallets for different purposes
- **DECIMAL precision** for accurate financial calculations
- **Database constraints** prevent invalid states (negative balances, etc.)
- **Comprehensive indexing** for query performance
- **Audit trail** with balance snapshots in every transaction
- **Repository pattern** with clean separation of data access and business logic
- **Automatic total balance calculation** via PostgreSQL triggers
- **Transaction direction tracking** for consistent balance operations
- **Default account management** with database constraints

### API Design
- **Idempotent transactions** prevent duplicate operations
- **RESTful endpoints** following standard conventions
- **Structured error responses** with specific error codes
- **Pagination and filtering** for scalability
- **AJV validation** for performance and standards compliance

### Security & Reliability
- **Atomic transactions** ensure data consistency
- **Input validation** at multiple levels
- **Proper error handling** without exposing internals
- **Health checks** for container orchestration

## 📈 Performance Considerations

- **Kysely query builder** for optimal SQL generation
- **Connection pooling** for database efficiency  
- **Strategic indexing** on frequently queried columns
- **Fastify framework** for high-throughput performance
- **Pagination** to handle large datasets

## 🚀 How to Improve

### Event-Driven Architecture with Outbox Pattern

For production-grade casino applications, implementing an event-driven architecture would provide significant benefits for reliability, scalability, and system integration.


#### Implementation Benefits

**Reliability & Consistency**
- **Guaranteed Event Delivery**: Events are persisted in the same transaction as business operations
- **At-Least-Once Processing**: Events won't be lost even if external services are down
- **Retry Mechanisms**: Failed events can be retried with exponential backoff
- **Dead Letter Queue**: Permanently failed events are preserved for investigation

**Microservices Integration**
- **Bonus Service**: React to transaction events to calculate and award bonuses
- **Notification Service**: Send real-time notifications for account activities
- **Analytics Service**: Process events for reporting and fraud detection
- **Audit Service**: Maintain comprehensive audit logs across all services

**Scalability & Performance**
- **Asynchronous Processing**: Heavy operations don't block transaction responses
- **Event Sourcing**: Can rebuild system state from event history
- **CQRS Implementation**: Separate read/write models for optimal performance
- **Message Streaming**: Events can be streamed to Apache Kafka or AWS EventBridge


#### Additional Improvements

- **Read Replicas**: Separate read traffic from transactional writes
- **Partitioning**: Partition large tables by date ranges
- **Materialized Views**: Pre-computed aggregations for reporting
- **Connection Pooling**: Advanced connection management with PgBouncer
- **Distributed Tracing**: OpenTelemetry integration across services
- **Metrics Collection**: Prometheus metrics for performance monitoring
- **Structured Logging**: Centralized logging with correlation IDs
- **JWT Authentication**: Secure API access with proper token validation
- **Rate Limiting**: Protect against abuse and DoS attacks

## 📝 License

MIT License - see LICENSE file for details.