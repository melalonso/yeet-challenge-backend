/**
 * Database connection configuration constants
 */

export const DATABASE_DEFAULTS = {
  host: 'localhost',
  port: 5432,
  user: 'yeet_user',
  password: 'yeet_pass',
  database: 'yeet_casino',
} as const;

/**
 * Get database configuration from environment variables with validation
 * Throws error for missing required environment variables
 */
export function getDatabaseConfig() {
  const host = process.env.DB_HOST;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD;
  const database = process.env.DB_NAME;

  // In production/CI, these should be required
  // In development/test, fall back to defaults
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction && (!host || !user || !password || !database)) {
    throw new Error(
      'Missing required database environment variables in production: DB_HOST, DB_USER, DB_PASSWORD, DB_NAME must be provided',
    );
  }

  return {
    host: host || DATABASE_DEFAULTS.host,
    port: parseInt(process.env.DB_PORT || DATABASE_DEFAULTS.port.toString()),
    user: user || DATABASE_DEFAULTS.user,
    password: password || DATABASE_DEFAULTS.password,
    database: database || DATABASE_DEFAULTS.database,
  };
}
