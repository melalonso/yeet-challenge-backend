/**
 * AJV validation schema for create account request
 */

import { CurrencyCodeSchema } from '../../common/schemas/validation.schemas';
import { JSONSchemaType } from 'ajv/dist/2020';
import { CreateAccountRequestDto } from '../dtos/create-account-request.dto';

export const CreateAccountRequestSchema: JSONSchemaType<CreateAccountRequestDto> =
  {
    type: 'object',
    properties: {
      accountName: { type: 'string', minLength: 1, maxLength: 100 },
      accountType: { type: 'string', minLength: 1, maxLength: 30 },
      currency: CurrencyCodeSchema,
    },
    required: ['accountName', 'accountType', 'currency'],
    additionalProperties: false,
  } as const;
