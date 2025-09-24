/**
 * AJV validation schema for User entity
 */

import {
  UuidSchema,
  TimestampSchema,
  EmailSchema,
} from '../../common/schemas/validation.schemas';
import { UserDto } from '../dtos/user.dto';
import { USER_STATUS_VALUES } from '../enums/user-status.enum';
import { JSONSchemaType } from 'ajv/dist/2020';

export const UserSchema: JSONSchemaType<UserDto> = {
  type: 'object',
  properties: {
    id: UuidSchema,
    username: { type: 'string', minLength: 3, maxLength: 50 },
    email: EmailSchema,
    status: { type: 'string', enum: USER_STATUS_VALUES },
    totalBalance: { type: 'string' },
    createdAt: TimestampSchema,
    updatedAt: TimestampSchema,
  },
  required: [
    'id',
    'username',
    'email',
    'status',
    'totalBalance',
    'createdAt',
    'updatedAt',
  ],
  additionalProperties: false,
} as const;
