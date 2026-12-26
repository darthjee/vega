import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Matches, Max, Min } from 'class-validator';
import { MAX_ID } from '../../core/parse-id.js';
import { MaxCodePoints, NO_CONTROL_CHARACTERS, trimString } from '../../core/string-validators.js';

/** Longest accepted token label, in code points (matches `auth_api_tokens.label`). */
export const API_TOKEN_LABEL_MAX_LENGTH = 255;

/** Longest accepted resource type, in code points (matches `auth_api_tokens.resource_type`). */
export const API_TOKEN_RESOURCE_TYPE_MAX_LENGTH = 64;

/**
 * Request body for `POST /api-tokens.json`: `label` and `resourceType` (trimmed, non-empty,
 * length-limited, free of control characters) and `resourceId` (a JSON integer from 1 to
 * `MAX_ID`; a numeric string is rejected). Only the shape of the scoped resource is checked.
 * Taken through `@StrictBody()`, so any other field (e.g. `userId`, `organizationId`,
 * `createdByUserId`) answers 400.
 */
export class CreateApiTokenDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxCodePoints(API_TOKEN_LABEL_MAX_LENGTH)
  @Matches(NO_CONTROL_CHARACTERS, { message: 'label must not contain control characters' })
    label!: string;

  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxCodePoints(API_TOKEN_RESOURCE_TYPE_MAX_LENGTH)
  @Matches(NO_CONTROL_CHARACTERS, { message: 'resourceType must not contain control characters' })
    resourceType!: string;

  @IsInt()
  @Min(1)
  @Max(MAX_ID)
    resourceId!: number;
}
