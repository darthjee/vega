/**
 * Build a load effect that drops late answers. Exported apart from the components so specs can
 * run it without a React renderer.
 *
 * @param {Function} load - Called as `load(isActive)`; starts the load.
 * @returns {Function} Effect callback, returning a cleanup after which `isActive()` is false.
 */
export default function buildLoadEffect(load) {
  return () => {
    let active = true;

    load(() => active);

    return () => {
      active = false;
    };
  };
}
