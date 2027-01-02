import type { HelpTopic } from './args.js';

const GLOBAL_OPTIONS = `Global options:
  --base-url <url>     Server URL, overriding VEGA_BASE_URL
  --timeout <seconds>  Limit of each request attempt; 1 to 300, default 30
  --help               Show the usage of the program or of a command
  --version            Show the version of the client
`;

const ENVIRONMENT = `Environment:
  VEGA_API_TOKEN       API token (required; no option accepts it)
  VEGA_BASE_URL        Server URL (required without --base-url)
`;

const USAGES: Record<HelpTopic, string> = {
  program: `Usage: vega-client [global options] <group> <command> [arguments] [options]

Groups:
  channel              Connect to, post to and read channels
`,
  channel: `Usage: vega-client [global options] channel <command> <channel-id> [options]

Commands:
  connect              Check that the token reaches the channel
  post                 Post a message
  read                 Read a page of messages
`,
  connect: `Usage: vega-client [global options] channel connect <channel-id>
`,
  post: `Usage: vega-client [global options] channel post <channel-id> --author <label> --message <text>

Options:
  --author <label>     Author label of the message (required)
  --message <text>     Content of the message (required)
`,
  read: `Usage: vega-client [global options] channel read <channel-id> [--after <cursor>] [--limit <n>]

Options:
  --after <cursor>     Read the messages after this cursor
  --limit <n>          Maximum number of messages
`,
};

export function helpText(topic: HelpTopic): string {
  return [USAGES[topic], GLOBAL_OPTIONS, ENVIRONMENT].join('\n');
}
