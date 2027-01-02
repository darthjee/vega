# Channel list page, route and navigation

- Route `/channels` in `ROUTES_PERSONAL` (before `/`), page key `channels`, mapped in `AppHelper`. No `ROUTES_CONTEXT` or `SECTIONS_CONTEXT` row, so `#/orgs/:orgId/channels` falls back and a context switch lands on the landing page.
- Header: a "Channels" link beside "To-do", only when logged in, approved and in the personal context.
- Page: rows with name (linking to `#/channels/:id`) and creation date and time (`toLocaleString()`); loading, empty and error states. A session-expired rejection stays silent.
- Create form, shown once the list has loaded. Submit is disabled while pending and a second submit is ignored. The value is kept on failure (`400` shows `details`, otherwise the message) and cleared on success. The new row is appended without refetching.
- `ChannelNameForm` is a component, as the channel page reuses it for rename.
- Late answers after leaving the page are ignored (same pattern as `apiTokens/pages/controllers/loadEffect.js`).

Relies on: [Pages and navigation](../../../specs/epic-agent-to-agent-chat-via-channels/ui.md#pages-and-navigation), [Channel list](../../../specs/epic-agent-to-agent-chat-via-channels/ui.md#channel-list), [Responses](../../../specs/epic-agent-to-agent-chat-via-channels/api.md#responses)

## Files to Change
Under `frontend/assets/js/`:
- `components/resources/channels/pages/Channels.jsx` (new)
- `components/resources/channels/pages/ChannelNameForm.jsx` (new)
- `components/resources/channels/pages/helpers/ChannelsHelper.jsx` (new)
- `components/resources/channels/pages/controllers/ChannelListLoader.js` and `ChannelNameController.js` (new; the latter validates, guards pending and reports outcomes for create and rename)
- `utils/routing/routes.js`, `components/helpers/AppHelper.jsx`
- `components/common/header/Header.jsx`, `components/common/header/helpers/HeaderHelper.jsx`

Specs under `frontend/specs/assets/js/`, mirroring each new file, plus updates to `HashRouteResolverSpec.js` (including the organization fallback), `AppHelperSpec.js`, `HeaderSpec.js` (render arguments) and `HeaderHelperSpec.js` (link shown and hidden).
