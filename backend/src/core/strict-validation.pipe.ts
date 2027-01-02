import {
  type ArgumentMetadata,
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';

/**
 * Validation pipe that rejects (400) unknown fields instead of stripping
 * them: `whitelist` + `forbidNonWhitelisted` + `transform`. Bound only to
 * custom parameters such as `@StrictBody()` (`validateCustomDecorators` lets it
 * validate them); the global pipe in `main.ts` stays unchanged and skips them.
 */
@Injectable()
export class StrictValidationPipe extends ValidationPipe {
  /**
   * Builds the pipe with the strict options.
   */
  constructor() {
    super({ whitelist: true, forbidNonWhitelisted: true, transform: true, validateCustomDecorators: true });
  }

  /**
   * Validates a value. A field named after an `Object.prototype` member (`constructor`,
   * `__proto__`, `toString`, ...) is rejected first: Nest and `class-transformer` drop those
   * silently, so `forbidNonWhitelisted` never sees them. No DTO declares such a field.
   * @param {unknown} value - The raw value.
   * @param {ArgumentMetadata} metadata - The parameter's metadata.
   * @returns {Promise<unknown>} The validated DTO instance.
   * @throws {BadRequestException} When a field is unknown or a value is invalid.
   */
  override async transform(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
    const hidden = Object.keys(value ?? {}).filter((key) => key in Object.prototype);

    if (hidden.length > 0) {
      throw new BadRequestException(hidden.map((key) => `property ${key} should not exist`));
    }

    return super.transform(value, metadata);
  }
}

/**
 * Reads the raw request body, for the `@StrictBody()` decorator.
 * @param {unknown} _data - Unused; required by `createParamDecorator`'s signature.
 * @param {ExecutionContext} context - The current execution context.
 * @returns {unknown} The request body.
 */
export const getRequestBody = (_data: unknown, context: ExecutionContext): unknown =>
  context.switchToHttp().getRequest<Request>().body;

const RequestBody = createParamDecorator(getRequestBody);

/**
 * Parameter decorator injecting the request body validated by
 * {@link StrictValidationPipe} against the parameter's DTO type: unknown fields
 * answer 400. Owner-scoped and organization handlers use it instead of `@Body()`.
 * @returns {ParameterDecorator} The parameter decorator.
 */
export const StrictBody = (): ParameterDecorator => RequestBody(new StrictValidationPipe());
