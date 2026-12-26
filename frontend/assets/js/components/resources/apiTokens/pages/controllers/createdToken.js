/**
 * Record a newly created token: its row joins the list, without the secret, and the secret
 * goes only to the secret panel.
 *
 * @param {{id: number, token: string, label: string, resourceType: string, resourceId: number,
 *   createdAt: string}} created - The create response.
 * @param {{setTokens: Function, setSecret: Function}} setters - React state setters.
 * @returns {void} Nothing.
 */
export default function recordCreatedToken(created, { setTokens, setSecret }) {
  const {
    id, token, label, resourceType, resourceId, createdAt,
  } = created;
  const row = {
    id, label, resourceType, resourceId, createdAt, lastUsedAt: null,
  };

  setTokens((tokens) => [...tokens, row]);
  setSecret({ id, token });
}
