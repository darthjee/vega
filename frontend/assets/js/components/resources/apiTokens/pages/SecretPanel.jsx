import { useState } from 'react';
import copySecret from './controllers/copySecret.js';
import SecretPanelHelper from './helpers/SecretPanelHelper.jsx';

/**
 * Panel showing a new token's raw secret until the user dismisses it.
 *
 * @param {object} props - Component props.
 * @param {{id: number, token: string}|null} props.secret - The secret to show, if any.
 * @param {Function} props.onDismiss - Discards the secret.
 * @returns {React.ReactElement|null} The panel, or `null` without a secret.
 */
export default function SecretPanel({ secret, onDismiss }) {
  const [copyStatus, setCopyStatus] = useState(null);

  if (!secret) {
    return null;
  }

  return SecretPanelHelper.render({ token: secret.token, copyStatus }, {
    onCopy: async () => setCopyStatus(await copySecret(secret.token)),
    onDismiss,
  });
}
