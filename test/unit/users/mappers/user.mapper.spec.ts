import { UserMapper } from '../../../../src/users/mappers/user.mapper';
import { MockFactory } from '../../../helpers/mock-factory';
import { UserStatus } from '../../../../src/users/enums/user-status.enum';

describe('UserMapper', () => {
  describe('toDto', () => {
    it('should convert database user to DTO with all fields', () => {
      // Arrange
      const dbUser = MockFactory.createUser({
        id: 'user-123',
        username: 'johndoe',
        email: 'john.doe@example.com',
        status: UserStatus.ACTIVE,
        total_balance: '2500.75',
        created_at: new Date('2023-01-01T10:00:00Z'),
        updated_at: new Date('2023-01-15T14:30:00Z'),
      });

      // Act
      const result = UserMapper.toDto(dbUser);

      // Assert
      expect(result).toEqual({
        id: 'user-123',
        username: 'johndoe',
        email: 'john.doe@example.com',
        status: UserStatus.ACTIVE,
        totalBalance: '2500.75',
        createdAt: '2023-01-01T10:00:00.000Z',
        updatedAt: '2023-01-15T14:30:00.000Z',
      });
    });

    it('should handle different user statuses correctly', () => {
      // Test different user statuses
      const statuses = [
        UserStatus.ACTIVE,
        UserStatus.SUSPENDED,
        UserStatus.INACTIVE,
      ];

      statuses.forEach((status) => {
        const dbUser = MockFactory.createUser({
          status,
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        });

        const result = UserMapper.toDto(dbUser);

        expect(result.status).toBe(status);
      });
    });

    it('should handle different total balance formats correctly', () => {
      // Test various balance formats
      const balances = ['0.00', '100.50', '1000000.99', '0.01', '999999.99'];

      balances.forEach((balance) => {
        const dbUser = MockFactory.createUser({
          total_balance: balance,
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        });

        const result = UserMapper.toDto(dbUser);

        expect(result.totalBalance).toBe(balance);
      });
    });

    it('should correctly format dates to ISO strings', () => {
      // Arrange
      const createdDate = new Date('2023-06-15T09:30:00.123Z');
      const updatedDate = new Date('2023-06-20T16:45:30.456Z');

      const dbUser = MockFactory.createUser({
        created_at: createdDate,
        updated_at: updatedDate,
      });

      // Act
      const result = UserMapper.toDto(dbUser);

      // Assert
      expect(result.createdAt).toBe('2023-06-15T09:30:00.123Z');
      expect(result.updatedAt).toBe('2023-06-20T16:45:30.456Z');
    });

    it('should handle different username formats correctly', () => {
      // Test various username formats
      const usernames = ['user123', 'john.doe', 'test-user', 'TestUser'];

      usernames.forEach((username) => {
        const dbUser = MockFactory.createUser({
          username,
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        });

        const result = UserMapper.toDto(dbUser);

        expect(result.username).toBe(username);
      });
    });

    it('should handle different email formats correctly', () => {
      // Test various email formats
      const emails = [
        'user@example.com',
        'test.user+tag@example.co.uk',
        'user123@subdomain.example.org',
        'firstname.lastname@company.com',
      ];

      emails.forEach((email) => {
        const dbUser = MockFactory.createUser({
          email,
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        });

        const result = UserMapper.toDto(dbUser);

        expect(result.email).toBe(email);
      });
    });

    it('should handle zero total balance correctly', () => {
      // Arrange
      const dbUser = MockFactory.createUser({
        total_balance: '0.00',
        created_at: new Date('2023-01-01T00:00:00Z'),
        updated_at: new Date('2023-01-01T00:00:00Z'),
      });

      // Act
      const result = UserMapper.toDto(dbUser);

      // Assert
      expect(result.totalBalance).toBe('0.00');
    });
  });

  describe('toDtoList', () => {
    it('should convert array of database users to DTOs', () => {
      // Arrange
      const dbUsers = [
        MockFactory.createUser({
          id: 'user-1',
          username: 'alice',
          email: 'alice@example.com',
          status: UserStatus.ACTIVE,
          total_balance: '1000.00',
          created_at: new Date('2023-01-01T10:00:00Z'),
          updated_at: new Date('2023-01-01T10:00:00Z'),
        }),
        MockFactory.createUser({
          id: 'user-2',
          username: 'bob',
          email: 'bob@example.com',
          status: UserStatus.SUSPENDED,
          total_balance: '500.50',
          created_at: new Date('2023-01-02T11:00:00Z'),
          updated_at: new Date('2023-01-02T11:00:00Z'),
        }),
        MockFactory.createUser({
          id: 'user-3',
          username: 'charlie',
          email: 'charlie@example.com',
          status: UserStatus.ACTIVE,
          total_balance: '2500.75',
          created_at: new Date('2023-01-03T12:00:00Z'),
          updated_at: new Date('2023-01-03T12:00:00Z'),
        }),
      ];

      // Act
      const result = UserMapper.toDtoList(dbUsers);

      // Assert
      expect(result).toHaveLength(3);

      expect(result[0].id).toBe('user-1');
      expect(result[0].username).toBe('alice');
      expect(result[0].email).toBe('alice@example.com');
      expect(result[0].status).toBe('active');
      expect(result[0].totalBalance).toBe('1000.00');

      expect(result[1].id).toBe('user-2');
      expect(result[1].username).toBe('bob');
      expect(result[1].email).toBe('bob@example.com');
      expect(result[1].status).toBe('suspended');
      expect(result[1].totalBalance).toBe('500.50');

      expect(result[2].id).toBe('user-3');
      expect(result[2].username).toBe('charlie');
      expect(result[2].email).toBe('charlie@example.com');
      expect(result[2].status).toBe('active');
      expect(result[2].totalBalance).toBe('2500.75');
    });

    it('should return empty array for empty input', () => {
      // Act
      const result = UserMapper.toDtoList([]);

      // Assert
      expect(result).toEqual([]);
    });

    it('should handle single user in array', () => {
      // Arrange
      const dbUser = MockFactory.createUser({
        id: 'single-user',
        username: 'singleuser',
        email: 'single@example.com',
        created_at: new Date('2023-01-01T00:00:00Z'),
        updated_at: new Date('2023-01-01T00:00:00Z'),
      });

      // Act
      const result = UserMapper.toDtoList([dbUser]);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('single-user');
      expect(result[0].username).toBe('singleuser');
      expect(result[0].email).toBe('single@example.com');
    });

    it('should maintain order of input array', () => {
      // Arrange
      const dbUsers = [
        MockFactory.createUser({
          id: 'user-z',
          username: 'zulu',
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        }),
        MockFactory.createUser({
          id: 'user-a',
          username: 'alpha',
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        }),
        MockFactory.createUser({
          id: 'user-m',
          username: 'mike',
          created_at: new Date('2023-01-01T00:00:00Z'),
          updated_at: new Date('2023-01-01T00:00:00Z'),
        }),
      ];

      // Act
      const result = UserMapper.toDtoList(dbUsers);

      // Assert
      expect(result).toHaveLength(3);
      expect(result[0].id).toBe('user-z');
      expect(result[1].id).toBe('user-a');
      expect(result[2].id).toBe('user-m');
    });
  });
});
