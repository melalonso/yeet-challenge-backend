/**
 * AJV validation schema for CreateUserRequestDto
 */

import { EmailSchema } from '../../common/schemas/validation.schemas';
import { CreateUserRequestDto } from '../dtos/create-user-request.dto';
import { USER_STATUS_VALUES } from '../enums/user-status.enum';
import { JSONSchemaType } from 'ajv/dist/2020';

export const CreateUserRequestSchema: JSONSchemaType<CreateUserRequestDto> = {
  type: 'object',
  properties: {
    username: {
      type: 'string',
      minLength: 3,
      maxLength: 50,
      pattern: '^[a-zA-Z0-9_-]+$',
    },
    email: EmailSchema,
    status: {
      type: 'string',
      enum: USER_STATUS_VALUES,
      nullable: true,
    },
  },
  required: ['username', 'email'],
  additionalProperties: false,
} as const;
