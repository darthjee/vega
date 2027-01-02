import { applyDecorators, createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import type { Request } from 'express';
import { MAX_ID } from '../../core/parse-id.js';
import { StrictValidationPipe } from '../../core/strict-validation.pipe.js';

/** Messages returned by a read that names no `limit`. */
export const DEFAULT_MESSAGE_LIMIT = 50;

/** Largest accepted `limit`. */
export const MAX_MESSAGE_LIMIT = 100;

// A decimal integer with no sign and no leading zeros (`0` itself excepted).
const DECIMAL_PATTERN = /^(?:0|[1-9][0-9]*)$/;

// Anything else (a repeated parameter's array included) is left as is, for `IsInt` to reject.
function toDecimal({ value }: TransformFnParams): unknown {
  return typeof value === 'string' && DECIMAL_PATTERN.test(value) ? Number(value) : value;
}

function decimalRules(field: string, min: number, max: number): PropertyDecorator {
  const message = `${field} must be a decimal integer from ${min} to ${max}`;

  return applyDecorators(
    Transform(toDecimal),
    IsInt({ message }),
    Min(min, { message }),
    Max(max, { message }),
  );
}

/**
 * Query of `GET /channels/:id/messages.json`: the `after` cursor (a sequence, default `0`) and the
 * page `limit` (default {@link DEFAULT_MESSAGE_LIMIT}). A sequence is a MySQL `int`, as ids are.
 * Taken through `@MessageQuery()`, so a repeated or any other parameter answers 400.
 */
export class MessageQueryDto {
  @decimalRules('after', 0, MAX_ID)
    after: number = 0;

  @decimalRules('limit', 1, MAX_MESSAGE_LIMIT)
    limit: number = DEFAULT_MESSAGE_LIMIT;
}

/**
 * Reads the raw query, for the `@MessageQuery()` decorator.
 * @param {unknown} _data - Unused; required by `createParamDecorator`'s signature.
 * @param {ExecutionContext} context - The current execution context.
 * @returns {unknown} The parsed query string, not yet validated.
 */
export const getRawQuery = (_data: unknown, context: ExecutionContext): unknown =>
  context.switchToHttp().getRequest<Request>().query;

const RawQuery = createParamDecorator(getRawQuery);

/**
 * Parameter decorator injecting the query validated by {@link StrictValidationPipe} against the
 * parameter's DTO type. Unlike `@Query()`, the global pipe skips it, so unknown parameters are
 * not stripped before the strict pipe can reject them.
 * @returns {ParameterDecorator} The parameter decorator.
 */
export const MessageQuery = (): ParameterDecorator => RawQuery(new StrictValidationPipe());
