import { useEffect, useMemo, useState } from 'react';
import ApiTokensLoader from '../controllers/ApiTokensLoader.js';
import RevocationController from '../controllers/RevocationController.js';
import buildLoadEffect from '../controllers/loadEffect.js';
import recordCreatedToken from '../controllers/createdToken.js';
import { API_TOKENS_STATUS } from '../controllers/apiTokenErrors.js';

/**
 * State and actions of the token page. The raw secret lives only here, in component state.
 *
 * @param {object} context - The active owner context.
 * @returns {{state: object, handlers: object}} The page state (`status`, `tokens`, `loadError`,
 *   `actionError`, `secret`, `pendingIds`) and its handlers.
 */
export default function useApiTokens(context) {
  const [tokens, setTokens] = useState(null);
  const [status, setStatus] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [secret, setSecret] = useState(null);
  const [pendingIds, setPendingIds] = useState(() => new Set());
  const loader = useMemo(() => new ApiTokensLoader(), []);
  const outcomes = useMemo(() => ({
    onNotFound: () => setStatus(API_TOKENS_STATUS.NOT_FOUND),
    onForbidden: () => setStatus(API_TOKENS_STATUS.FORBIDDEN),
  }), []);
  const revocation = useMemo(() => new RevocationController({
    setTokens,
    setSecret,
    setPendingIds,
    setActionError,
    onForbidden: outcomes.onForbidden,
    reload: (owner) => loader.load(owner, {
      ...outcomes, onLoaded: setTokens, onError: setActionError,
    }),
  }), [loader, outcomes]);
  const actions = useMemo(() => ({
    ...outcomes,
    onDismiss: () => setSecret(null),
    onCreated: (created) => recordCreatedToken(created, { setTokens, setSecret }),
  }), [outcomes]);

  useEffect(() => buildLoadEffect((isActive) => loader.load(context, {
    ...outcomes, onLoaded: setTokens, onError: setLoadError,
  }, isActive))(), [loader, context, outcomes]);

  return {
    state: {
      status, tokens, loadError, actionError, secret, pendingIds,
    },
    handlers: { ...actions, onRevoke: (token) => revocation.revoke(context, token) },
  };
}
