/**
 * AJV validation schema for user pagination query
 */

import { PaginationSchema } from '../../common/schemas/validation.schemas';
import { SORT_ORDER_VALUES } from '../../shared/enums/sort-order.enum';
import { JSONSchemaType } from 'ajv/dist/2020';
import { UserPaginationQueryDto } from '../dtos/user-pagination-query.dto';

export const UserPaginationQuerySchema: JSONSchemaType<UserPaginationQueryDto> =
  {
    type: 'object',
    properties: {
      ...PaginationSchema.properties,
      sort: {
        type: 'string',
        enum: ['username', 'createdAt', 'status', 'totalBalance'],
      },
      order: {
        type: 'string',
        enum: SORT_ORDER_VALUES,
        nullable: true,
      },
    },
    required: [],
    additionalProperties: false,
  } as const;
