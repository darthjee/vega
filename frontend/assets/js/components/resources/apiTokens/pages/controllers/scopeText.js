/**
 * Describe the resource a token is scoped to.
 *
 * @description `<displayName>: <name>` for a registered type whose resource is known;
 * `<displayName> #<id>` while it is loading, unknown or its loader failed; `<type> #<id>` for
 * an unregistered type.
 * @param {{resourceType: string, resourceId: number}} token - The token.
 * @param {Array<object>} registry - The resource type registry.
 * @param {Map<string, Map<number, string>>} names - The loaded resource names, by type.
 * @returns {string} The scope text.
 */
export default function scopeText({ resourceType, resourceId }, registry, names) {
  const entry = registry.find((candidate) => candidate.type === resourceType);

  if (!entry) {
    return `${resourceType} #${resourceId}`;
  }

  const name = names.get(resourceType)?.get(resourceId);

  return name === undefined
    ? `${entry.displayName} #${resourceId}`
    : `${entry.displayName}: ${name}`;
}
