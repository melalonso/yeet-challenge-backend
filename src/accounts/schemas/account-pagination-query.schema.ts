/**
 * AJV validation schema for AccountPaginationQueryDto
 */

import { JSONSchemaType } from 'ajv';
import { AccountPaginationQueryDto } from '../dtos/account-pagination-query.dto';
import { PaginationSchema } from '../../common/schemas/validation.schemas';

export const AccountPaginationQuerySchema: JSONSchemaType<AccountPaginationQueryDto> =
  {
    type: 'object',
    properties: {
      ...PaginationSchema.properties,
    },
    required: [],
    additionalProperties: false,
  } as const;
