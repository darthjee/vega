import { useEffect, useMemo, useState } from 'react';
import ScopeNamesLoader from '../controllers/ScopeNamesLoader.js';

/**
 * Load the resource names of the listed tokens, without delaying the list.
 *
 * @param {object} context - The active owner context.
 * @param {Array<object>|null} tokens - The listed tokens, `null` while loading.
 * @param {Array<object>} registry - The resource type registry.
 * @returns {Map<string, Map<number, string>>} The names loaded so far, by type and id.
 */
export default function useScopeNames(context, tokens, registry) {
  const [names, setNames] = useState(() => new Map());
  const loader = useMemo(() => new ScopeNamesLoader(), []);

  useEffect(() => {
    loader.load(context, tokens, registry, (type, byId) => {
      setNames((current) => new Map(current).set(type, byId));
    });
  }, [loader, context, tokens, registry]);

  return names;
}
