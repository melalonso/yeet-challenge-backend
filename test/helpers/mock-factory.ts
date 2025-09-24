export class MockFactory {
  static createUser(overrides: Partial<any> = {}): any {
    return {
      id: 'mock-user-id',
      username: 'mockuser',
      email: 'mock@example.com',
      status: 'active',
      total_balance: '100.00',
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides,
    };
  }

  static createAccount(overrides: Partial<any> = {}): any {
    return {
      id: 'mock-account-id',
      user_id: 'mock-user-id',
      account_name: 'Mock Account',
      account_type: 'checking',
      currency: 'USD',
      balance: '100.00',
      status: 'active',
      is_default: true,
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides,
    };
  }

  static createAccountRequest(overrides: Partial<any> = {}): any {
    return {
      accountName: 'Mock Account',
      accountType: 'checking',
      currency: 'USD',
      ...overrides,
    };
  }

  static createTransaction(overrides: Partial<any> = {}): any {
    return {
      id: 'mock-transaction-id',
      account_id: 'mock-account-id',
      user_id: 'mock-user-id',
      type: 'deposit',
      direction: 1,
      amount: '50.00',
      balance_before: '50.00',
      balance_after: '100.00',
      description: 'Mock transaction',
      created_at: new Date(),
      ...overrides,
    };
  }

  static createTransactionRequest(overrides: Partial<any> = {}): any {
    return {
      accountId: 'mock-account-id',
      type: 'deposit',
      amount: '50.00',
      description: 'Mock transaction',
      ...overrides,
    };
  }

  static createTransactionQuery(overrides: Partial<any> = {}): any {
    return {
      userId: 'mock-user-id',
      page: 1,
      limit: 20,
      sortBy: 'created_at',
      sortOrder: 'desc',
      ...overrides,
    };
  }

  static createUserQuery(overrides: Partial<any> = {}): any {
    return {
      page: 1,
      limit: 20,
      sortBy: 'username',
      sortOrder: 'asc',
      ...overrides,
    };
  }
}