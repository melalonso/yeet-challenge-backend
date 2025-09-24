import { TransactionMapper } from '../../../../src/transactions/mappers/transaction.mapper';
import { MockFactory } from '../../../helpers/mock-factory';
import { TransactionType } from '../../../../src/transactions/enums/transaction-type.enum';

describe('TransactionMapper', () => {
  describe('toDto', () => {
    it('should convert database transaction to DTO with all fields', () => {
      // Arrange
      const dbTransaction = MockFactory.createTransaction({
        id: 'tx-123',
        account_id: 'acc-456',
        user_id: 'user-789',
        type: TransactionType.DEPOSIT,
        direction: 1 as const,
        amount: '100.50',
        balance_before: '50.25',
        balance_after: '150.75',
        description: 'Test deposit',
        external_ref: 'ext-ref-123',
        created_at: new Date('2023-01-01T10:00:00Z'),
      });

      // Act
      const result = TransactionMapper.toDto(dbTransaction);

      // Assert
      expect(result).toEqual({
        id: 'tx-123',
        accountId: 'acc-456',
        userId: 'user-789',
        type: TransactionType.DEPOSIT,
        direction: 1 as const,
        amount: '100.50',
        balanceBefore: '50.25',
        balanceAfter: '150.75',
        description: 'Test deposit',
        externalRef: 'ext-ref-123',
        createdAt: '2023-01-01T10:00:00.000Z',
      });
    });

    it('should convert database transaction to DTO without optional fields', () => {
      // Arrange
      const dbTransaction = MockFactory.createTransaction({
        id: 'tx-456',
        account_id: 'acc-789',
        user_id: 'user-123',
        type: TransactionType.WITHDRAWAL,
        direction: -1 as const,
        amount: '25.00',
        balance_before: '100.00',
        balance_after: '75.00',
        description: null,
        external_ref: null,
        created_at: new Date('2023-02-01T15:30:00Z'),
      });

      // Act
      const result = TransactionMapper.toDto(dbTransaction);

      // Assert
      expect(result).toEqual({
        id: 'tx-456',
        accountId: 'acc-789',
        userId: 'user-123',
        type: TransactionType.WITHDRAWAL,
        direction: -1 as const,
        amount: '25.00',
        balanceBefore: '100.00',
        balanceAfter: '75.00',
        createdAt: '2023-02-01T15:30:00.000Z',
      });

      // Ensure optional fields are not present
      expect(result).not.toHaveProperty('description');
      expect(result).not.toHaveProperty('externalRef');
    });

    it('should handle different transaction types correctly', () => {
      // Test each transaction type
      const transactionTypes = [
        TransactionType.DEPOSIT,
        TransactionType.WITHDRAWAL,
        TransactionType.WAGER,
        TransactionType.PAYOUT,
        TransactionType.BONUS,
        TransactionType.ADJUSTMENT,
        TransactionType.REFUND,
        TransactionType.TRANSFER,
        TransactionType.FEE,
      ];

      transactionTypes.forEach((type) => {
        const dbTransaction = MockFactory.createTransaction({
          type,
          created_at: new Date('2023-01-01T00:00:00Z'),
        });

        const result = TransactionMapper.toDto(dbTransaction);

        expect(result.type).toBe(type);
      });
    });

    it('should handle different direction values correctly', () => {
      // Test credit transaction (direction: 1)
      const creditTransaction = MockFactory.createTransaction({
        direction: 1 as const,
        created_at: new Date('2023-01-01T00:00:00Z'),
      });

      const creditResult = TransactionMapper.toDto(creditTransaction);
      expect(creditResult.direction).toBe(1);

      // Test debit transaction (direction: -1)
      const debitTransaction = MockFactory.createTransaction({
        direction: -1 as const,
        created_at: new Date('2023-01-01T00:00:00Z'),
      });

      const debitResult = TransactionMapper.toDto(debitTransaction);
      expect(debitResult.direction).toBe(-1);
    });

    it('should correctly format date to ISO string', () => {
      // Arrange
      const testDate = new Date('2023-12-25T14:30:45.123Z');
      const dbTransaction = MockFactory.createTransaction({
        created_at: testDate,
      });

      // Act
      const result = TransactionMapper.toDto(dbTransaction);

      // Assert
      expect(result.createdAt).toBe('2023-12-25T14:30:45.123Z');
    });
  });

  describe('toDtoList', () => {
    it('should convert array of database transactions to DTOs', () => {
      // Arrange
      const dbTransactions = [
        MockFactory.createTransaction({
          id: 'tx-1',
          type: TransactionType.DEPOSIT,
          amount: '100.00',
          created_at: new Date('2023-01-01T10:00:00Z'),
        }),
        MockFactory.createTransaction({
          id: 'tx-2',
          type: TransactionType.WITHDRAWAL,
          amount: '50.00',
          created_at: new Date('2023-01-02T11:00:00Z'),
        }),
        MockFactory.createTransaction({
          id: 'tx-3',
          type: TransactionType.BONUS,
          amount: '25.00',
          description: 'Welcome bonus',
          created_at: new Date('2023-01-03T12:00:00Z'),
        }),
      ];

      // Act
      const result = TransactionMapper.toDtoList(dbTransactions);

      // Assert
      expect(result).toHaveLength(3);
      expect(result[0].id).toBe('tx-1');
      expect(result[0].type).toBe('deposit');
      expect(result[0].amount).toBe('100.00');
      expect(result[1].id).toBe('tx-2');
      expect(result[1].type).toBe('withdrawal');
      expect(result[1].amount).toBe('50.00');
      expect(result[2].id).toBe('tx-3');
      expect(result[2].type).toBe('bonus');
      expect(result[2].amount).toBe('25.00');
      expect(result[2].description).toBe('Welcome bonus');
    });

    it('should return empty array for empty input', () => {
      // Act
      const result = TransactionMapper.toDtoList([]);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle single transaction in array', () => {
      // Arrange
      const dbTransaction = MockFactory.createTransaction({
        id: 'single-tx',
        created_at: new Date('2023-01-01T00:00:00Z'),
      });

      // Act
      const result = TransactionMapper.toDtoList([dbTransaction]);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('single-tx');
    });
  });
});
