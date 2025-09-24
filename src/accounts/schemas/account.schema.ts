/**
 * AJV validation schema for Account entity
 */

import {
  UuidSchema,
  TimestampSchema,
  CurrencyAmountSchema,
} from '../../common/schemas/validation.schemas';
import { AccountDto } from '../dtos/account.dto';
import { ACCOUNT_STATUS_VALUES } from '../enums/account-status.enum';
import { JSONSchemaType } from 'ajv/dist/2020';

export const AccountSchema: JSONSchemaType<AccountDto> = {
  type: 'object',
  properties: {
    id: UuidSchema,
    userId: UuidSchema,
    accountName: { type: 'string', minLength: 1, maxLength: 100 },
    accountType: { type: 'string', minLength: 1, maxLength: 30 },
    currency: { type: 'string', minLength: 3, maxLength: 3 },
    balance: CurrencyAmountSchema,
    status: { type: 'string', enum: ACCOUNT_STATUS_VALUES },
    createdAt: TimestampSchema,
    updatedAt: TimestampSchema,
    isDefault: { type: 'boolean' },
  },
  required: [
    'id',
    'userId',
    'accountName',
    'accountType',
    'currency',
    'balance',
    'status',
    'createdAt',
    'updatedAt',
    'isDefault',
  ],
  additionalProperties: false,
} as const;
