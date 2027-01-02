import { IsMessageAuthor, IsMessageContent } from './channel-field-rules.js';

/**
 * Request body for `POST /channels/:id/messages.json`: `author` and `content`,
 * both required (see {@link IsMessageAuthor} and {@link IsMessageContent}).
 * Taken through `@StrictBody()`, so any other field (e.g. `sequence`,
 * `channelId`, `createdAt`) answers 400.
 */
export class CreateMessageDto {
  @IsMessageAuthor()
    author!: string;

  @IsMessageContent()
    content!: string;
}
