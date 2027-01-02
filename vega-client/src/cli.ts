import { parseCommandLine } from './args.js';
import { execute, type Interruption } from './channel.js';
import { type Environment, isInsecure, loadConfiguration } from './configuration.js';
import { ConfigurationError, UsageError } from './errors.js';
import { Failure } from './failure.js';
import { helpText } from './help.js';
import { redact } from './redact.js';

export interface Context extends Interruption {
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
 * @param {Context} context - environment, version, outputs and interruption
 * @returns {Promise<number>} the exit code
 */
export async function run(argv: string[], context: Context): Promise<number> {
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
    const configuration = loadConfiguration(
      context.env,
      baseUrlOption,
      invocation.timeoutSeconds,
    );

    if (isInsecure(configuration.baseUrl)) {
      context.stderr('vega-client: warning: plain http sends the token unencrypted\n');
    }
    context.stdout(`${await execute(configuration, invocation.operation, context)}\n`);
    return EXIT_SUCCESS;
  } catch (error) {
    if (error instanceof UsageError || error instanceof ConfigurationError) {
      // These messages are fixed text: redacting them could only leak a short secret by
      // showing where it was replaced.
      context.stderr(`vega-client: ${error.message}\n`);
      return EXIT_USAGE;
    }

    if (error instanceof Failure) {
      diagnose(error.message);
      return error.exitCode;
    }

    diagnose(`unexpected error: ${error instanceof Error ? error.message : String(error)}`);
    return EXIT_UNEXPECTED;
  }
}
