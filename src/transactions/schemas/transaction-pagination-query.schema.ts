/**
 * AJV validation schema for TransactionPaginationQueryDto
 */

import { JSONSchemaType } from 'ajv';
import { TransactionPaginationQueryDto } from '../dtos/transaction-pagination-query.dto';
import { PaginationSchema } from '../../common/schemas/validation.schemas';
import { TRANSACTION_TYPE_VALUES } from '../enums/transaction-type.enum';

export const TransactionPaginationQuerySchema: JSONSchemaType<TransactionPaginationQueryDto> =
  {
    type: 'object',
    properties: {
      ...PaginationSchema.properties,
      type: {
        type: 'string',
        enum: TRANSACTION_TYPE_VALUES,
        nullable: true,
      },
      fromDate: {
        type: 'string',
        format: 'date-time',
        nullable: true,
      },
      toDate: {
        type: 'string',
        format: 'date-time',
        nullable: true,
      },
    },
    required: [],
    additionalProperties: false,
  } as const;
