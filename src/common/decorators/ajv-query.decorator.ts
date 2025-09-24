import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AjvValidationPipe } from '../pipes/ajv-validation.pipe';

export const AjvQuery = createParamDecorator(
  (schema: any, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const pipe = new AjvValidationPipe(schema);
    return pipe.transform(request.query);
  },
);

export const AjvBody = createParamDecorator(
  (schema: any, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const pipe = new AjvValidationPipe(schema);
    return pipe.transform(request.body);
  },
);

export const AjvParam = createParamDecorator(
  (data: { schema: any; paramName: string }, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const pipe = new AjvValidationPipe(data.schema);
    const paramValue = request.params[data.paramName];
    return pipe.transform(paramValue);
  },
);
