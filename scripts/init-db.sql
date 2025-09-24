-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  total_balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT check_status_valid CHECK (status IN ('active', 'suspended', 'inactive'))
);

-- Accounts table
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_name VARCHAR(100) NOT NULL,
  account_type VARCHAR(30) NOT NULL DEFAULT 'main',
  currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT check_balance_non_negative CHECK (balance >= 0),
  CONSTRAINT check_account_status_valid CHECK (status IN ('active', 'suspended', 'closed')),
  UNIQUE(user_id, account_type, currency)
);

-- Transactions table
CREATE TABLE transactions (
  id UUID PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL,
  direction SMALLINT NOT NULL CHECK (direction IN (-1, 1)),
  amount DECIMAL(15,2) NOT NULL,
  balance_before DECIMAL(15,2) NOT NULL,
  balance_after DECIMAL(15,2) NOT NULL,
  description TEXT,
  external_ref TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT check_amount_positive CHECK (amount > 0),
  CONSTRAINT check_type_valid CHECK (type IN ('deposit', 'withdrawal', 'wager', 'payout', 'bonus', 'adjustment', 'refund', 'fee', 'transfer'))
);

-- Indexes for performance
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_status ON users(status);

CREATE INDEX idx_accounts_user_id ON accounts(user_id);
CREATE INDEX idx_accounts_status ON accounts(status);
CREATE INDEX idx_accounts_created_at ON accounts(created_at);
CREATE INDEX idx_accounts_is_default ON accounts(is_default);
CREATE UNIQUE INDEX idx_accounts_user_default ON accounts(user_id) WHERE is_default = true;

CREATE INDEX idx_transactions_account_id ON transactions(account_id);
CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_type_date ON transactions(type, created_at);
CREATE INDEX idx_transactions_user_id_date ON transactions(user_id, created_at);
CREATE INDEX idx_transactions_external_ref ON transactions(external_ref);

-- Update trigger for users table
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at 
  BEFORE UPDATE ON users 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_accounts_updated_at 
  BEFORE UPDATE ON accounts 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- Function to update user total balance
CREATE OR REPLACE FUNCTION update_user_total_balance()
RETURNS TRIGGER AS $$
BEGIN
  -- Calculate total balance for the user from all active accounts
  UPDATE users 
  SET total_balance = (
    SELECT COALESCE(SUM(balance::DECIMAL), 0.00)
    FROM accounts 
    WHERE user_id = COALESCE(NEW.user_id, OLD.user_id)
    AND status = 'active'
  )
  WHERE id = COALESCE(NEW.user_id, OLD.user_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger for INSERT/UPDATE on accounts
CREATE TRIGGER trigger_update_user_balance_after_account_change
  AFTER INSERT OR UPDATE OF balance, status ON accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_user_total_balance();

-- Trigger for DELETE on accounts
CREATE TRIGGER trigger_update_user_balance_after_account_delete
  AFTER DELETE ON accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_user_total_balance();