/** An error of the command line itself: unknown, repeated, missing or invalid input. */
export class UsageError extends Error {}

/** A missing or invalid setting. */
export class ConfigurationError extends Error {}
