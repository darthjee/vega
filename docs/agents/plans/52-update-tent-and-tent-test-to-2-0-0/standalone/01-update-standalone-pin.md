# Update standalone pin

Replace the root standalone Tent pin with `darthjee/tent:2.0.0` plus its multi-architecture index digest. Ensure image-build arguments and online/offline smoke tests consume the same pin.

## Files to Change

- `images` — update the Tent key to a valid 2.0.0 digest pin.
- `docs/agents/specs/standalone-distribution/images.md` — update the documented example pin.
