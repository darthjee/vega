const REPLACEMENT = '[REDACTED]';

/**
 * Replaces every occurrence of a secret, as it is or as it would be escaped in a JSON string.
 *
 * @param {string} text - text about to be printed
 * @param {...(string | undefined)} secrets - values that must not be printed
 * @returns {string} the redacted text
 */
export function redact(text: string, ...secrets: (string | undefined)[]): string {
  return secrets.reduce<string>((result, secret) => {
    if (!secret) {
      return result;
    }

    const escaped = JSON.stringify(secret).slice(1, -1);
    const slashEscaped = escaped.replaceAll('/', '\\/');
    return [slashEscaped, escaped, secret].reduce(
      (current, form) => current.replaceAll(form, REPLACEMENT),
      result,
    );
  }, text);
}
