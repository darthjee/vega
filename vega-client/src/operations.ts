/** A `channel` command, as typed data. Values are the strings of the command line. */
export type Operation =
  | { kind: 'connect'; channelId: string }
  | { kind: 'post'; channelId: string; author: string; content: string }
  | { kind: 'read'; channelId: string; after?: string; limit?: string };

export type CommandName = Operation['kind'];
