export function createMockDatabaseService() {
  const mocks = {
    // Core query methods
    selectFrom: jest.fn(),
    selectAll: jest.fn(),
    select: jest.fn(),
    where: jest.fn(),
    orderBy: jest.fn(),
    limit: jest.fn(),
    offset: jest.fn(),
    execute: jest.fn(),
    executeTakeFirst: jest.fn(),
    executeTakeFirstOrThrow: jest.fn(),
    
    // Insert/Update methods
    insertInto: jest.fn(),
    updateTable: jest.fn(),
    values: jest.fn(),
    set: jest.fn(),
    returningAll: jest.fn(),
    
    // Transaction methods
    transaction: jest.fn(),
    forUpdate: jest.fn(),
  };

  // Create the main query chain object that supports all fluent API methods
  const createQueryChain = () => ({
    selectAll: mocks.selectAll,
    select: mocks.select,
    where: mocks.where,
    orderBy: mocks.orderBy,
    limit: mocks.limit,
    offset: mocks.offset,
    forUpdate: mocks.forUpdate,
    execute: mocks.execute,
    executeTakeFirst: mocks.executeTakeFirst,
    executeTakeFirstOrThrow: mocks.executeTakeFirstOrThrow,
  });

  const queryChain = createQueryChain();

  // Make each chainable method return a new chain object
  mocks.selectAll.mockImplementation(() => queryChain);
  mocks.select.mockImplementation(() => queryChain);
  mocks.where.mockImplementation(() => queryChain);
  mocks.orderBy.mockImplementation(() => queryChain);
  mocks.limit.mockImplementation(() => queryChain);
  mocks.offset.mockImplementation(() => queryChain);
  mocks.forUpdate.mockImplementation(() => queryChain);

  // Terminal methods should return promises
  mocks.execute.mockResolvedValue([]);
  mocks.executeTakeFirst.mockResolvedValue(null);
  mocks.executeTakeFirstOrThrow.mockResolvedValue({});

  // selectFrom should return the chain
  mocks.selectFrom.mockImplementation(() => queryChain);

  // Insert chain
  const insertChain = {
    values: mocks.values,
  };
  
  const valuesChain = {
    returningAll: mocks.returningAll,
    execute: mocks.execute,
    executeTakeFirstOrThrow: mocks.executeTakeFirstOrThrow,
  };

  const returningChain = {
    execute: mocks.execute,
    executeTakeFirstOrThrow: mocks.executeTakeFirstOrThrow,
  };

  mocks.insertInto.mockImplementation(() => insertChain);
  mocks.values.mockImplementation(() => valuesChain);
  mocks.returningAll.mockImplementation(() => returningChain);

  // Update chain
  const updateChain = {
    set: mocks.set,
  };

  const setChain = {
    where: mocks.where,
    execute: mocks.execute,
    executeTakeFirstOrThrow: mocks.executeTakeFirstOrThrow,
  };

  mocks.updateTable.mockImplementation(() => updateChain);
  mocks.set.mockImplementation(() => setChain);

  // Transaction implementation
  mocks.transaction.mockImplementation(() => ({
    execute: jest.fn().mockImplementation((callback) => {
      // When inside a transaction, calls should also be tracked on the main mocks
      const mockTrx = {
        selectFrom: jest.fn().mockImplementation((table) => {
          mocks.selectFrom(table); // Track the call on main mock
          return createQueryChain();
        }),
        insertInto: jest.fn().mockImplementation((table) => {
          mocks.insertInto(table); // Track the call on main mock
          return {
            values: jest.fn().mockImplementation((vals) => {
              mocks.values(vals); // Track the call on main mock
              return {
                returningAll: jest.fn().mockImplementation(() => {
                  mocks.returningAll(); // Track the call on main mock
                  return {
                    executeTakeFirstOrThrow: jest.fn().mockResolvedValue({}),
                  };
                }),
                execute: jest.fn().mockResolvedValue({}),
              };
            }),
          };
        }),
        updateTable: jest.fn().mockImplementation((table) => {
          mocks.updateTable(table); // Track the call on main mock
          return {
            set: jest.fn().mockImplementation((vals) => {
              mocks.set(vals); // Track the call on main mock
              return {
                where: jest.fn().mockImplementation((col, op, val) => {
                  mocks.where(col, op, val); // Track the call on main mock
                  return {
                    execute: jest.fn().mockResolvedValue({}),
                    executeTakeFirstOrThrow: jest.fn().mockResolvedValue({}),
                  };
                }),
              };
            }),
          };
        }),
      };
      return callback(mockTrx);
    }),
  }));

  return {
    kysely: {
      selectFrom: mocks.selectFrom,
      insertInto: mocks.insertInto,
      updateTable: mocks.updateTable,
      transaction: mocks.transaction,
    },
    mocks,
  };
}