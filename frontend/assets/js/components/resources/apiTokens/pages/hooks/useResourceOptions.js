import { useEffect, useState } from 'react';
import buildLoadEffect from '../controllers/loadEffect.js';
import { currentOptions, loadResourceOptions } from '../controllers/resourceOptions.js';

/**
 * Load the resources of the type selected in the create form.
 *
 * @param {object} context - The active owner context.
 * @param {object} [entry] - The selected registry entry, if any.
 * @returns {{status: string, items: Array<object>, error: (string|null)}} The options.
 */
export default function useResourceOptions(context, entry) {
  const [result, setResult] = useState(null);

  useEffect(() => buildLoadEffect(
    (isActive) => loadResourceOptions(context, entry, setResult, isActive),
  )(), [context, entry]);

  return currentOptions(result, entry);
}
