import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import Ajv, { JSONSchemaType, ErrorObject } from 'ajv';
import addFormats from 'ajv-formats';

@Injectable()
export class AjvValidationPipe implements PipeTransform {
  private ajv: Ajv;

  constructor(private schema: JSONSchemaType<any>) {
    this.ajv = new Ajv({ allErrors: true, coerceTypes: true });
    addFormats(this.ajv);
  }

  transform(value: any) {
    const validate = this.ajv.compile(this.schema);
    const isValid = validate(value);

    if (!isValid) {
      const errors = this.formatErrors(validate.errors || []);
      throw new BadRequestException({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input data',
          details: errors,
        },
      });
    }

    return value;
  }

  private formatErrors(errors: ErrorObject[]): any[] {
    return errors.map((error) => ({
      field: error.instancePath.slice(1) || error.keyword,
      message: error.message,
      value: error.data,
    }));
  }
}
