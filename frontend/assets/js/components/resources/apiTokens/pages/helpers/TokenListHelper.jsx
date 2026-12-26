import scopeText from '../controllers/scopeText.js';

/**
 * Format a timestamp in the browser's locale.
 *
 * @param {string} value - The ISO timestamp.
 * @returns {string} The date and time.
 */
function formatDate(value) {
  return new Date(value).toLocaleString();
}

/**
 * Render the revoke cell of a row, only for a role that may manage tokens.
 *
 * @param {object} token - The row's token.
 * @param {object} state - The list state.
 * @param {object} handlers - The list handlers.
 * @returns {React.ReactElement|null} The cell, or `null`.
 */
function renderRevoke(token, state, handlers) {
  if (!state.canManage) {
    return null;
  }

  return (
    <td>
      <button
        type="button"
        className="btn btn-sm btn-danger"
        disabled={state.pendingIds.has(token.id)}
        onClick={() => handlers.onRevoke(token)}
      >
        Revoke
      </button>
    </td>
  );
}

/**
 * Render the table of tokens.
 *
 * @param {object} state - The list state.
 * @param {object} handlers - The list handlers.
 * @returns {React.ReactElement} The table.
 */
function renderTable(state, handlers) {
  const {
    tokens, canManage, registry, names,
  } = state;

  return (
    <table className="table">
      <thead>
        <tr>
          <th>Label</th>
          <th>Scope</th>
          <th>Created</th>
          <th>Last used</th>
          {canManage && <th aria-label="Actions" />}
        </tr>
      </thead>
      <tbody>
        {tokens.map((token) => (
          <tr key={token.id}>
            <td className="text-break">{token.label}</td>
            <td className="text-break">{scopeText(token, registry, names)}</td>
            <td>{formatDate(token.createdAt)}</td>
            <td>{token.lastUsedAt ? formatDate(token.lastUsedAt) : 'Never'}</td>
            {renderRevoke(token, state, handlers)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Rendering helper for the token list.
 */
const TokenListHelper = {
  /**
   * Render the list: an error, a loading notice, the empty state or the table.
   *
   * @param {{tokens: (Array<object>|null), loadError: (string|null), canManage: boolean,
   *   pendingIds: Set<number>, registry: Array<object>, names: Map}} state - The list state
   *   (`tokens` is `null` while loading).
   * @param {{onRevoke: Function}} handlers - The list handlers.
   * @returns {React.ReactElement} The list.
   */
  render(state, handlers) {
    if (state.loadError) {
      return <div className="alert alert-danger">{state.loadError}</div>;
    }

    if (!state.tokens) {
      return <p className="text-muted">Loading…</p>;
    }

    if (state.tokens.length === 0) {
      return <p className="text-muted">No tokens yet.</p>;
    }

    return renderTable(state, handlers);
  },
};

export default TokenListHelper;
