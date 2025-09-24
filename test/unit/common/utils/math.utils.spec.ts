import { MathUtils } from '../../../../src/common/utils/math.utils';

describe('MathUtils', () => {
  describe('parseCurrency', () => {
    it('should parse valid currency strings', () => {
      expect(MathUtils.parseCurrency('100.50')).toBe(100.5);
      expect(MathUtils.parseCurrency('0.00')).toBe(0);
      expect(MathUtils.parseCurrency('1234.99')).toBe(1234.99);
      expect(MathUtils.parseCurrency('0.01')).toBe(0.01);
    });

    it('should parse whole numbers', () => {
      expect(MathUtils.parseCurrency('100')).toBe(100);
      expect(MathUtils.parseCurrency('0')).toBe(0);
    });

    it('should throw error for invalid currency strings', () => {
      expect(() => MathUtils.parseCurrency('invalid')).toThrow('Invalid currency value: invalid');
      expect(() => MathUtils.parseCurrency('')).toThrow('Invalid currency value: ');
      expect(() => MathUtils.parseCurrency('abc.123')).toThrow('Invalid currency value: abc.123');
    });
  });

  describe('calculateNewBalance', () => {
    it('should calculate correct balance for credit transactions', () => {
      expect(MathUtils.calculateNewBalance(100, 50, 1)).toBe(150);
      expect(MathUtils.calculateNewBalance(0, 100, 1)).toBe(100);
      expect(MathUtils.calculateNewBalance(500.25, 99.75, 1)).toBe(600);
    });

    it('should calculate correct balance for debit transactions', () => {
      expect(MathUtils.calculateNewBalance(100, 50, -1)).toBe(50);
      expect(MathUtils.calculateNewBalance(100, 100, -1)).toBe(0);
      expect(MathUtils.calculateNewBalance(500.25, 99.75, -1)).toBe(400.5);
    });

    it('should allow negative balances for debit transactions', () => {
      expect(MathUtils.calculateNewBalance(100, 150, -1)).toBe(-50);
    });

    it('should throw error for negative amounts', () => {
      expect(() => MathUtils.calculateNewBalance(100, -50, 1)).toThrow('Transaction amount must be positive');
      expect(() => MathUtils.calculateNewBalance(100, -0.01, -1)).toThrow('Transaction amount must be positive');
    });
  });

  describe('calculateNewBalanceFromStrings', () => {
    it('should calculate balance from string inputs', () => {
      expect(MathUtils.calculateNewBalanceFromStrings('100.00', '50.00', 1)).toBe(150);
      expect(MathUtils.calculateNewBalanceFromStrings('100.00', '50.00', -1)).toBe(50);
    });

    it('should throw error for invalid string inputs', () => {
      expect(() => MathUtils.calculateNewBalanceFromStrings('invalid', '50.00', 1)).toThrow('Invalid currency value: invalid');
      expect(() => MathUtils.calculateNewBalanceFromStrings('100.00', 'invalid', 1)).toThrow('Invalid currency value: invalid');
    });
  });

  describe('formatCurrency', () => {
    it('should format numbers to 2 decimal places', () => {
      expect(MathUtils.formatCurrency(100)).toBe('100.00');
      expect(MathUtils.formatCurrency(100.5)).toBe('100.50');
      expect(MathUtils.formatCurrency(100.123)).toBe('100.12');
      expect(MathUtils.formatCurrency(0)).toBe('0.00');
      expect(MathUtils.formatCurrency(0.1)).toBe('0.10');
    });

    it('should handle negative numbers', () => {
      expect(MathUtils.formatCurrency(-100)).toBe('-100.00');
      expect(MathUtils.formatCurrency(-0.01)).toBe('-0.01');
    });
  });

  describe('calculatePages', () => {
    it('should calculate correct number of pages', () => {
      expect(MathUtils.calculatePages(100, 10)).toBe(10);
      expect(MathUtils.calculatePages(95, 10)).toBe(10);
      expect(MathUtils.calculatePages(91, 10)).toBe(10);
      expect(MathUtils.calculatePages(90, 10)).toBe(9);
      expect(MathUtils.calculatePages(1, 10)).toBe(1);
      expect(MathUtils.calculatePages(0, 10)).toBe(0);
    });

    it('should throw error for invalid limit', () => {
      expect(() => MathUtils.calculatePages(100, 0)).toThrow('Page limit must be greater than 0');
      expect(() => MathUtils.calculatePages(100, -1)).toThrow('Page limit must be greater than 0');
    });
  });

  describe('calculateOffset', () => {
    it('should calculate correct offset for pagination', () => {
      expect(MathUtils.calculateOffset(1, 10)).toBe(0);
      expect(MathUtils.calculateOffset(2, 10)).toBe(10);
      expect(MathUtils.calculateOffset(3, 10)).toBe(20);
      expect(MathUtils.calculateOffset(1, 5)).toBe(0);
      expect(MathUtils.calculateOffset(2, 5)).toBe(5);
    });

    it('should throw error for invalid page number', () => {
      expect(() => MathUtils.calculateOffset(0, 10)).toThrow('Page number must be greater than 0');
      expect(() => MathUtils.calculateOffset(-1, 10)).toThrow('Page number must be greater than 0');
    });

    it('should throw error for invalid limit', () => {
      expect(() => MathUtils.calculateOffset(1, 0)).toThrow('Page limit must be greater than 0');
      expect(() => MathUtils.calculateOffset(1, -1)).toThrow('Page limit must be greater than 0');
    });
  });

  describe('hasSufficientBalance', () => {
    it('should return true when balance is sufficient', () => {
      expect(MathUtils.hasSufficientBalance(100, 50)).toBe(true);
      expect(MathUtils.hasSufficientBalance(100, 100)).toBe(true);
      expect(MathUtils.hasSufficientBalance(500.75, 500.75)).toBe(true);
    });

    it('should return false when balance is insufficient', () => {
      expect(MathUtils.hasSufficientBalance(100, 150)).toBe(false);
      expect(MathUtils.hasSufficientBalance(0, 0.01)).toBe(false);
      expect(MathUtils.hasSufficientBalance(99.99, 100)).toBe(false);
    });

    it('should handle edge cases', () => {
      expect(MathUtils.hasSufficientBalance(0, 0)).toBe(true);
      expect(MathUtils.hasSufficientBalance(0.01, 0.01)).toBe(true);
    });
  });

  describe('validatePositive', () => {
    it('should not throw for positive numbers', () => {
      expect(() => MathUtils.validatePositive(1, 'Amount')).not.toThrow();
      expect(() => MathUtils.validatePositive(0.01, 'Amount')).not.toThrow();
      expect(() => MathUtils.validatePositive(1000, 'Amount')).not.toThrow();
    });

    it('should throw for zero and negative numbers', () => {
      expect(() => MathUtils.validatePositive(0, 'Amount')).toThrow('Amount must be greater than zero');
      expect(() => MathUtils.validatePositive(-1, 'Amount')).toThrow('Amount must be greater than zero');
      expect(() => MathUtils.validatePositive(-0.01, 'Amount')).toThrow('Amount must be greater than zero');
    });

    it('should include field name in error message', () => {
      expect(() => MathUtils.validatePositive(0, 'Transaction Amount')).toThrow('Transaction Amount must be greater than zero');
    });
  });

  describe('validateNonNegative', () => {
    it('should not throw for positive numbers and zero', () => {
      expect(() => MathUtils.validateNonNegative(0, 'Balance')).not.toThrow();
      expect(() => MathUtils.validateNonNegative(1, 'Balance')).not.toThrow();
      expect(() => MathUtils.validateNonNegative(0.01, 'Balance')).not.toThrow();
    });

    it('should throw for negative numbers', () => {
      expect(() => MathUtils.validateNonNegative(-1, 'Balance')).toThrow('Balance must not be negative');
      expect(() => MathUtils.validateNonNegative(-0.01, 'Balance')).toThrow('Balance must not be negative');
    });

    it('should include field name in error message', () => {
      expect(() => MathUtils.validateNonNegative(-1, 'Account Balance')).toThrow('Account Balance must not be negative');
    });
  });
});