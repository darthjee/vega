import { COPY_STATUS } from '../controllers/copySecret.js';

const COPY_MESSAGES = new Map([
  [COPY_STATUS.COPIED, 'Copied.'],
  [COPY_STATUS.FAILED, 'Could not copy. Select the token and copy it by hand.'],
]);

/**
 * Render the outcome of the last copy, if any.
 *
 * @param {string|null} copyStatus - One of the copy outcomes, or `null`.
 * @returns {React.ReactElement|null} The message, or `null`.
 */
function renderCopyStatus(copyStatus) {
  if (!copyStatus) {
    return null;
  }

  return <p className="mb-2" role="status">{COPY_MESSAGES.get(copyStatus)}</p>;
}

/**
 * Rendering helper for the one-time secret panel.
 */
const SecretPanelHelper = {
  /**
   * Render the panel.
   *
   * @param {{token: string, copyStatus: (string|null)}} state - The secret and copy outcome.
   * @param {{onCopy: Function, onDismiss: Function}} handlers - The panel handlers.
   * @returns {React.ReactElement} The panel.
   */
  render({ token, copyStatus }, { onCopy, onDismiss }) {
    return (
      <div className="alert alert-success">
        <p>Copy your new token now. It cannot be shown again.</p>
        <div className="input-group mb-2">
          <input
            className="form-control font-monospace"
            aria-label="New token"
            value={token}
            readOnly
            onFocus={(event) => event.target.select()}
          />
          <button type="button" className="btn btn-outline-secondary" onClick={onCopy}>Copy</button>
        </div>
        {renderCopyStatus(copyStatus)}
        <button type="button" className="btn btn-sm btn-secondary" onClick={onDismiss}>Dismiss</button>
      </div>
    );
  },
};

export default SecretPanelHelper;
