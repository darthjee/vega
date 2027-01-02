# Field rules

Define reusable validation for `name`, `author` and `content`. Only `name` is applied to a request
here; #79 applies the other two to the post body.

Relies on: [Field rules](../../../specs/epic-agent-to-agent-chat-via-channels/model.md#field-rules), [Bodies](../../../specs/epic-agent-to-agent-chat-via-channels/api.md#bodies).

- Core (generic): a well-formed Unicode check rejecting unpaired surrogates, as a `u`-flag pattern
  (`\p{Cs}`) valid under `ES2022`, not `String.prototype.isWellFormed`.
- Channel module: composed property decorators for the three fields, with exported length constants.
  - `name`: string, trimmed, 1 to 100 code points, no control characters, well-formed.
  - `author`: string, required, trimmed, 1 to 64, no control characters, well-formed.
  - `content`: string, 1 to 4000, not only whitespace, no control characters except LF and tab,
    well-formed, not transformed.
- Reuse `trimString`, `MaxCodePoints` and `NO_CONTROL_CHARACTERS`. No case folding or normalization.
- `ChannelNameDto` has only `name`, for create and rename.

Tests: each rule at its bounds with multi-byte characters, control characters, unpaired surrogates,
missing and non-string values, and stored-as-sent `content`.

## Files to Change
- `backend/src/core/string-validators.ts`
- `backend/src/channel/dto/channel-field-rules.ts` (new)
- `backend/src/channel/dto/channel-name.dto.ts` (new)
- `backend/tests/core/string-validators.spec.ts`
- `backend/tests/channel/channel-field-rules.spec.ts` (new)
