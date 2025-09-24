import { AccountMapper } from '../../../../src/accounts/mappers/account.mapper';
import { MockFactory } from '../../../helpers/mock-factory';
import { AccountStatus } from '../../../../src/accounts/enums/account-status.enum';

describe('AccountMapper', () => {
  describe('toDto', () => {
    it('should convert database account to DTO with all fields', () => {
      // Arrange
      const dbAccount = MockFactory.createAccount({
        id: 'acc-123',
        user_id: 'user-456',
        account_name: 'Main Checking',
        account_type: 'checking',
        currency: 'USD',
        balance: '1250.75',
        status: AccountStatus.ACTIVE,
        is_default: true,
        created_at: new Date('2023-01-01T10:00:00Z'),
        updated_at: new Date('2023-01-15T14:30:00Z'),
      });

      // Act
      const result = AccountMapper.toDto(dbAccount);

      // Assert
      expect(result).toEqual({
        id: 'acc-123',
        userId: 'user-456',
        accountName: 'Main Checking',
        accountType: 'checking',
        currency: 'USD',
        balance: '1250.75',
        status: AccountStatus.ACTIVE,
        isDefault: true,
        createdAt: '2023-01-01T10:00:00.000Z',
        updatedAt: '2023-01-15T14:30:00.000Z',
      });
    });

    it('should handle different account types correctly', () => {
      // Test different account types
      const accountTypes = ['checking', 'savings', 'credit', 'wallet'];

      accountTypes.forEach((accountType) => {
        const dbAccount = MockFactory.createAccount({
          account_type: accountType,
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        });

        const result = AccountMapper.toDto(dbAccount);

        expect(result.accountType).toBe(accountType);
      });
    });

    it('should handle different currencies correctly', () => {
      // Test different currencies
      const currencies = ['USD', 'EUR', 'GBP', 'CAD', 'JPY', 'BTC', 'ETH'];

      currencies.forEach((currency) => {
        const dbAccount = MockFactory.createAccount({
          currency,
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        });

        const result = AccountMapper.toDto(dbAccount);

        expect(result.currency).toBe(currency);
      });
    });

    it('should handle different account statuses correctly', () => {
      // Test different account statuses
      const statuses = [
        AccountStatus.ACTIVE,
        AccountStatus.SUSPENDED,
        AccountStatus.CLOSED,
      ];

      statuses.forEach((status) => {
        const dbAccount = MockFactory.createAccount({
          status,
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        });

        const result = AccountMapper.toDto(dbAccount);

        expect(result.status).toBe(status);
      });
    });

    it('should handle default and non-default accounts correctly', () => {
      // Test default account
      const defaultAccount = MockFactory.createAccount({
        is_default: true,
        created_at: new Date('2023-01-01T00:00:00Z'),
        updated_at: new Date('2023-01-01T00:00:00Z'),
      });

      const defaultResult = AccountMapper.toDto(defaultAccount);
      expect(defaultResult.isDefault).toBe(true);

      // Test non-default account
      const nonDefaultAccount = MockFactory.createAccount({
        is_default: false,
        created_at: new Date('2023-01-01T00:00:00Z'),
        updated_at: new Date('2023-01-01T00:00:00Z'),
      });

      const nonDefaultResult = AccountMapper.toDto(nonDefaultAccount);
      expect(nonDefaultResult.isDefault).toBe(false);
    });

    it('should correctly format dates to ISO strings', () => {
      // Arrange
      const createdDate = new Date('2023-06-15T09:30:00.123Z');
      const updatedDate = new Date('2023-06-20T16:45:30.456Z');

      const dbAccount = MockFactory.createAccount({
        created_at: createdDate,
        updated_at: updatedDate,
      });

      // Act
      const result = AccountMapper.toDto(dbAccount);

      // Assert
      expect(result.createdAt).toBe('2023-06-15T09:30:00.123Z');
      expect(result.updatedAt).toBe('2023-06-20T16:45:30.456Z');
    });

    it('should handle different balance formats correctly', () => {
      // Test various balance formats
      const balances = ['0.00', '100.50', '1000000.99', '0.01'];

      balances.forEach((balance) => {
        const dbAccount = MockFactory.createAccount({
          balance,
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        });

        const result = AccountMapper.toDto(dbAccount);

        expect(result.balance).toBe(balance);
      });
    });
  });

  describe('toDtoList', () => {
    it('should convert array of database accounts to DTOs', () => {
      // Arrange
      const dbAccounts = [
        MockFactory.createAccount({
          id: 'acc-1',
          account_name: 'Primary Account',
          account_type: 'checking',
          currency: 'USD',
          balance: '1000.00',
          is_default: true,
          created_at: new Date('2023-01-01T10:00:00Z'),
          updated_at: new Date('2023-01-01T10:00:00Z'),
        }),
        MockFactory.createAccount({
          id: 'acc-2',
          account_name: 'Savings Account',
          account_type: 'savings',
          currency: 'EUR',
          balance: '500.50',
          is_default: false,
          created_at: new Date('2023-01-02T11:00:00Z'),
          updated_at: new Date('2023-01-02T11:00:00Z'),
        }),
        MockFactory.createAccount({
          id: 'acc-3',
          account_name: 'Credit Account',
          account_type: 'credit',
          currency: 'GBP',
          balance: '2500.75',
          is_default: false,
          created_at: new Date('2023-01-03T12:00:00Z'),
          updated_at: new Date('2023-01-03T12:00:00Z'),
        }),
      ];

      // Act
      const result = AccountMapper.toDtoList(dbAccounts);

      // Assert
      expect(result).toHaveLength(3);

      expect(result[0].id).toBe('acc-1');
      expect(result[0].accountName).toBe('Primary Account');
      expect(result[0].accountType).toBe('checking');
      expect(result[0].currency).toBe('USD');
      expect(result[0].balance).toBe('1000.00');
      expect(result[0].isDefault).toBe(true);

      expect(result[1].id).toBe('acc-2');
      expect(result[1].accountName).toBe('Savings Account');
      expect(result[1].accountType).toBe('savings');
      expect(result[1].currency).toBe('EUR');
      expect(result[1].balance).toBe('500.50');
      expect(result[1].isDefault).toBe(false);

      expect(result[2].id).toBe('acc-3');
      expect(result[2].accountName).toBe('Credit Account');
      expect(result[2].accountType).toBe('credit');
      expect(result[2].currency).toBe('GBP');
      expect(result[2].balance).toBe('2500.75');
      expect(result[2].isDefault).toBe(false);
    });

    it('should return empty array for empty input', () => {
      // Act
      const result = AccountMapper.toDtoList([]);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle single account in array', () => {
      // Arrange
      const dbAccount = MockFactory.createAccount({
        id: 'single-acc',
        account_name: 'Single Account',
        created_at: new Date('2023-01-01T00:00:00Z'),
        updated_at: new Date('2023-01-01T00:00:00Z'),
      });

      // Act
      const result = AccountMapper.toDtoList([dbAccount]);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('single-acc');
      expect(result[0].accountName).toBe('Single Account');
    });
  });
});
