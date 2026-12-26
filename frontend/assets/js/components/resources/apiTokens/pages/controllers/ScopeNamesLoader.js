/**
 * Loads the resource names shown in the token list, calling each registered type's loader at
 * most once per instance (one instance per page visit).
 */
export default class ScopeNamesLoader {
  #requested = new Set();

  /**
   * Start the loaders of the registered types present in the list and not requested yet.
   *
   * @param {object} context - The active owner context.
   * @param {Array<object>|null} tokens - The listed tokens, `null` while loading.
   * @param {Array<object>} registry - The resource type registry.
   * @param {Function} onResolved - Called as `onResolved(type, namesById)` per loaded type.
   * @returns {Promise<void>} Resolves once the started loaders settled.
   */
  async load(context, tokens, registry, onResolved) {
    const types = new Set((tokens ?? []).map((token) => token.resourceType));
    const pending = registry.filter(
      (entry) => types.has(entry.type) && !this.#requested.has(entry.type),
    );

    pending.forEach((entry) => this.#requested.add(entry.type));

    await Promise.all(pending.map((entry) => this.#loadType(context, entry, onResolved)));
  }

  /**
   * Run one loader; a failure leaves the type unnamed, so its scopes keep the `#id` fallback.
   *
   * @param {object} context - The active owner context.
   * @param {object} entry - The registry entry.
   * @param {Function} onResolved - Receives the type and its names by id.
   * @returns {Promise<void>} Resolves once settled.
   */
  async #loadType(context, entry, onResolved) {
    try {
      const resources = await entry.loadResources(context);

      onResolved(entry.type, new Map(resources.map(({ id, name }) => [id, name])));
    } catch {
      // The scope text falls back to `<displayName> #<id>`.
    }
  }
}
