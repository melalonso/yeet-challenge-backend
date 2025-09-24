/**
 * Common validation schemas for reuse across the application
 */

export const UuidSchema = {
  type: 'string',
  format: 'uuid',
} as const;

export const PaginationSchema = {
  type: 'object',
  properties: {
    page: { type: 'integer', minimum: 1 },
    limit: { type: 'integer', minimum: 1, maximum: 100 },
  },
  required: [],
  additionalProperties: false,
} as const;

export const TimestampSchema = {
  type: 'string',
  format: 'date-time',
} as const;

export const EmailSchema = {
  type: 'string',
  format: 'email',
} as const;

export const CurrencyAmountSchema = {
  type: 'string',
  pattern: '^\\d+\\.\\d{2}$',
} as const;

export const CurrencyCodeSchema = {
  type: 'string',
  minLength: 3,
  maxLength: 3,
  pattern: '^[A-Z]{3}$',
} as const;
