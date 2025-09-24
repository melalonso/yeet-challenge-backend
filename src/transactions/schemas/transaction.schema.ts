/**
 * AJV validation schema for Transaction entity
 */

import {
  UuidSchema,
  TimestampSchema,
  CurrencyAmountSchema,
} from '../../common/schemas/validation.schemas';
import { TransactionDto } from '../dtos/transaction.dto';
import { DIRECTION_TYPE_VALUES } from '../enums/direction.enum';
import { TRANSACTION_TYPE_VALUES } from '../enums/transaction-type.enum';
import { JSONSchemaType } from 'ajv/dist/2020';

export const TransactionSchema: JSONSchemaType<TransactionDto> = {
  type: 'object',
  properties: {
    id: UuidSchema,
    accountId: UuidSchema,
    userId: UuidSchema,
    type: {
      type: 'string',
      enum: TRANSACTION_TYPE_VALUES,
    },
    direction: {
      type: 'number',
      enum: DIRECTION_TYPE_VALUES,
    },
    amount: CurrencyAmountSchema,
    balanceBefore: CurrencyAmountSchema,
    balanceAfter: CurrencyAmountSchema,
    description: { type: 'string', nullable: true },
    externalRef: { type: 'string', nullable: true },
    createdAt: TimestampSchema,
  },
  required: [
    'id',
    'accountId',
    'userId',
    'type',
    'direction',
    'amount',
    'balanceBefore',
    'balanceAfter',
    'createdAt',
  ],
  additionalProperties: false,
} as const;
