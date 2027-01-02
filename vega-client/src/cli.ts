import { parseCommandLine } from './args.js';
import { type Environment, isInsecure, loadConfiguration } from './configuration.js';
import { ConfigurationError, UsageError } from './errors.js';
import { helpText } from './help.js';
import { redact } from './redact.js';

export interface Context {
  env: Environment;
  version: string;
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

const EXIT_SUCCESS = 0;
const EXIT_UNEXPECTED = 1;
const EXIT_USAGE = 2;

/**
 * Runs the client once.
 *
 * @param {string[]} argv - arguments after the executable
 * @param {Context} context - environment, version and outputs
 * @returns {number} the exit code
 */
export function run(argv: string[], context: Context): number {
  let baseUrlOption: string | undefined;
  const diagnose = (message: string) => {
    const { VEGA_API_TOKEN: token, VEGA_BASE_URL: baseUrl } = context.env;

    context.stderr(`vega-client: ${redact(message, token, baseUrl, baseUrlOption)}\n`);
  };

  try {
    const invocation = parseCommandLine(argv);

    if (invocation.type === 'help') {
      context.stdout(helpText(invocation.topic));
      return EXIT_SUCCESS;
    }
    if (invocation.type === 'version') {
      context.stdout(`${context.version}\n`);
      return EXIT_SUCCESS;
    }

    baseUrlOption = invocation.baseUrl;
    const { baseUrl } = loadConfiguration(context.env, baseUrlOption, invocation.timeoutSeconds);

    if (isInsecure(baseUrl)) {
      context.stderr('vega-client: warning: plain http sends the token unencrypted\n');
    }
    diagnose(`channel ${invocation.operation.kind} is not implemented yet`);
    return EXIT_UNEXPECTED;
  } catch (error) {
    if (error instanceof UsageError || error instanceof ConfigurationError) {
      // These messages are fixed text: redacting them could only leak a short secret by
      // showing where it was replaced.
      context.stderr(`vega-client: ${error.message}\n`);
      return EXIT_USAGE;
    }

    diagnose(`unexpected error: ${error instanceof Error ? error.message : String(error)}`);
    return EXIT_UNEXPECTED;
  }
}
