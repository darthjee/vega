/** Exit codes of a command that reached, or tried to reach, the server. */
export const ExitCode = {
  authentication: 3,
  notFound: 4,
  rejected: 5,
  server: 6,
  network: 7,
  invalidResponse: 8,
  interrupted: 130,
  terminated: 143,
} as const;

/** A command that failed for a known cause. Its message is redacted before it is printed. */
export class Failure extends Error {
  readonly exitCode: number;

  constructor(message: string, exitCode: number) {
    super(message);
    this.exitCode = exitCode;
  }
}
