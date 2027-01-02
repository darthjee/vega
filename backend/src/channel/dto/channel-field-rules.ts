import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, Matches } from 'class-validator';
import {
  MaxCodePoints,
  NO_CONTROL_CHARACTERS,
  trimString,
  WELL_FORMED_UNICODE,
} from '../../core/string-validators.js';

/** Longest accepted channel name, in code points (matches `channels.name`). */
export const CHANNEL_NAME_MAX_LENGTH = 100;

/** Longest accepted message author label, in code points (matches `channel_messages.author`). */
export const MESSAGE_AUTHOR_MAX_LENGTH = 64;

/** Longest accepted message content, in code points. */
export const MESSAGE_CONTENT_MAX_LENGTH = 4000;

// Any character but a control one, line feed and tab excepted.
const CONTENT_CHARACTERS = /^(?:[\n\t]|[^\p{Cc}])*$/u;

// At least one non-whitespace character.
const NOT_BLANK = /\S/u;

function wellFormed(field: string): PropertyDecorator {
  return Matches(WELL_FORMED_UNICODE, { message: `${field} must be well-formed Unicode` });
}

// A required one-line label: trimmed, then 1 to `max` code points without control characters.
function labelRules(field: string, max: number): PropertyDecorator {
  return applyDecorators(
    Transform(trimString),
    IsString(),
    IsNotEmpty(),
    MaxCodePoints(max),
    Matches(NO_CONTROL_CHARACTERS, { message: `${field} must not contain control characters` }),
    wellFormed(field),
  );
}

/**
 * Property decorator applying the channel `name` rules: a string, trimmed, 1 to
 * {@link CHANNEL_NAME_MAX_LENGTH} code points, no control characters, well-formed.
 * @returns {PropertyDecorator} The composed decorator.
 */
export function IsChannelName(): PropertyDecorator {
  return labelRules('name', CHANNEL_NAME_MAX_LENGTH);
}

/**
 * Property decorator applying the message `author` rules: a required string, trimmed, 1 to
 * {@link MESSAGE_AUTHOR_MAX_LENGTH} code points, no control characters, well-formed.
 * @returns {PropertyDecorator} The composed decorator.
 */
export function IsMessageAuthor(): PropertyDecorator {
  return labelRules('author', MESSAGE_AUTHOR_MAX_LENGTH);
}

/**
 * Property decorator applying the message `content` rules: a string of 1 to
 * {@link MESSAGE_CONTENT_MAX_LENGTH} code points, not only whitespace, no control characters except
 * line feed and tab, well-formed. The value is never transformed.
 * @returns {PropertyDecorator} The composed decorator.
 */
export function IsMessageContent(): PropertyDecorator {
  return applyDecorators(
    IsString(),
    Matches(NOT_BLANK, { message: 'content must not be blank' }),
    MaxCodePoints(MESSAGE_CONTENT_MAX_LENGTH),
    Matches(CONTENT_CHARACTERS, {
      message: 'content must not contain control characters other than line feed and tab',
    }),
    wellFormed('content'),
  );
}
