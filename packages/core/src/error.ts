/**
 * Options for {@link BetterJsError}.
 */
export interface BetterJsErrorOptions {
  /** A short, stable machine-readable code, such as `"E_TIMEOUT"`. */
  code?: string;
  /** The underlying error or value that caused this one. */
  cause?: unknown;
}

/**
 * Base class for errors raised by BetterJS packages.
 *
 * Carries an optional stable `code` and the original `cause`, so errors stay
 * inspectable across layers.
 *
 * @example
 * class TimeoutError extends BetterJsError {
 *   constructor(ms: number) {
 *     super(`timed out after ${ms}ms`, { code: "E_TIMEOUT" });
 *     this.name = "TimeoutError";
 *   }
 * }
 */
export class BetterJsError extends Error {
  /** A short, stable machine-readable code, when given. */
  readonly code: string | undefined;

  constructor(message: string, options: BetterJsErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "BetterJsError";
    this.code = options.code;
  }
}
