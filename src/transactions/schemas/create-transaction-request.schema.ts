/**
 * AJV validation schema for create transaction request
 */

import {
  UuidSchema,
  CurrencyAmountSchema,
} from '../../common/schemas/validation.schemas';
import { CreateTransactionRequestDto } from '../dtos/create-transaction-request.dto';
import { TRANSACTION_TYPE_VALUES } from '../enums/transaction-type.enum';
import { JSONSchemaType } from 'ajv/dist/2020';

export const CreateTransactionRequestSchema: JSONSchemaType<CreateTransactionRequestDto> =
  {
    type: 'object',
    properties: {
      accountId: UuidSchema,
      type: {
        type: 'string',
        enum: TRANSACTION_TYPE_VALUES,
      },
      amount: CurrencyAmountSchema,
      description: { type: 'string', nullable: true },
      externalRef: { type: 'string', nullable: true },
    },
    required: ['accountId', 'type', 'amount'],
    additionalProperties: false,
  } as const;
