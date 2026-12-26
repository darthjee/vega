# Route, section and menu item

- Add `['/api-tokens', 'api-tokens']` to `ROUTES_CONTEXT` and `['/api-tokens', '/api-tokens']` to
  `SECTIONS_CONTEXT`; map the page key in `AppHelper`.
- Add "API tokens" to the "My account" dropdown, with
  `contextHash(context, '/api-tokens')` computed in `Header` as `todoHref` is, defaulting to
  `#/api-tokens`.
- Specs: both routes resolve, and a context switch from the page lands on it in the new context.

Relies on: [ui.md](../../../specs/api-tokens/ui.md#page-and-navigation)

## Files to Change
- `frontend/assets/js/utils/routing/routes.js`
- `frontend/assets/js/components/helpers/AppHelper.jsx`
- `frontend/assets/js/components/common/header/Header.jsx`
- `frontend/assets/js/components/common/header/helpers/HeaderHelper.jsx`
- matching specs under `frontend/specs/`
