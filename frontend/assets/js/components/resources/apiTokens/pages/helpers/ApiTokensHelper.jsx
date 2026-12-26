import NotFound from '../../../../common/notFound/NotFound.jsx';
import PermissionDenied from '../../../../common/PermissionDenied.jsx';
import { API_TOKENS_STATUS } from '../controllers/apiTokenErrors.js';
import CreateTokenSection from '../CreateTokenSection.jsx';
import SecretPanel from '../SecretPanel.jsx';
import TokenListHelper from './TokenListHelper.jsx';

/**
 * Name the owner of the listed tokens.
 *
 * @param {object} context - The active owner context.
 * @param {Array<object>} orgs - The loaded organizations.
 * @returns {string} `Personal`, or the organization's name (`Organization` until loaded).
 */
function ownerName(context, orgs) {
  if (context.kind === 'personal') {
    return 'Personal';
  }

  return orgs.find((org) => String(org.id) === String(context.orgId))?.name ?? 'Organization';
}

/**
 * Render the error of the last action, if any.
 *
 * @param {string|null} actionError - The message.
 * @returns {React.ReactElement|null} The alert, or `null`.
 */
function renderActionError(actionError) {
  if (!actionError) {
    return null;
  }

  return <div className="alert alert-danger" role="alert">{actionError}</div>;
}

/**
 * Render the view that takes over the page after a `404` or a `403`.
 *
 * @param {string} status - One of {@link API_TOKENS_STATUS}.
 * @returns {React.ReactElement} The Not-found or permission-denied view.
 */
function renderBlocked(status) {
  return status === API_TOKENS_STATUS.NOT_FOUND ? <NotFound /> : <PermissionDenied />;
}

/**
 * Rendering helper for the token page.
 */
const ApiTokensHelper = {
  /**
   * Render the page: heading, secret panel, creation area and list; or, when blocked, the
   * Not-found or permission-denied view alone.
   *
   * @param {object} state - The page state: the list state (see {@link TokenListHelper}) plus
   *   `status`, `context`, `orgs`, `secret` and `actionError`.
   * @param {{onRevoke: Function, onDismiss: Function, onCreated: Function,
   *   onNotFound: Function, onForbidden: Function}} handlers - The page handlers.
   * @returns {React.ReactElement} The page.
   */
  render(state, handlers) {
    const {
      context, orgs, secret, actionError, tokens, canManage, registry,
    } = state;

    if (state.status) {
      return renderBlocked(state.status);
    }

    return (
      <div className="container mt-4">
        <h1>{`API tokens: ${ownerName(context, orgs)}`}</h1>
        <SecretPanel key={secret?.id ?? 'none'} secret={secret} onDismiss={handlers.onDismiss} />
        <CreateTokenSection
          visible={canManage && tokens !== null && !secret}
          context={context}
          registry={registry}
          onCreated={handlers.onCreated}
          onNotFound={handlers.onNotFound}
          onForbidden={handlers.onForbidden}
        />
        {renderActionError(actionError)}
        {TokenListHelper.render(state, handlers)}
      </div>
    );
  },
};

export default ApiTokensHelper;
