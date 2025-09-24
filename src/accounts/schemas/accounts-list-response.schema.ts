/**
 * AJV validation schema for accounts list response
 */

import { JSONSchemaType } from 'ajv/dist/2020';
import { AccountSchema } from './account.schema';
import { AccountsListResponseDto } from '../dtos/accounts-list-response.dto';

export const AccountsListResponseSchema: JSONSchemaType<AccountsListResponseDto> =
  {
    type: 'object',
    properties: {
      data: {
        type: 'array',
        items: AccountSchema,
      },
    },
    required: ['data'],
    additionalProperties: false,
  } as const;
