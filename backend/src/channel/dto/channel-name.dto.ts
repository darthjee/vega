import { IsChannelName } from './channel-field-rules.js';

/**
 * Request body for `POST /channels.json` and `PATCH /channels/:id.json`: only
 * `name`, required in both (see {@link IsChannelName}). Taken through
 * `@StrictBody()`, so any other field (e.g. `user_id`, `organization_id`, `id`)
 * answers 400.
 */
export class ChannelNameDto {
  @IsChannelName()
    name!: string;
}
