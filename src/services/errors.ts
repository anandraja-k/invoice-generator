/**
 * A error carrying a message that is safe and useful to show the user.
 *
 * Native failures (no printer service, storage permission denied, a corrupt image)
 * surface as opaque platform strings. Wrapping them here means every screen can show
 * something a supplier can act on, while the original is kept for the console.
 */
export class AppError extends Error {
  override readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = 'AppError';
    this.cause = cause;
  }
}

/** Extract a loggable description from an unknown throwable. */
export function describeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return 'Unknown error';
  }
}

/** Turn any throwable into an AppError with a friendly headline. */
export function toAppError(error: unknown, fallbackMessage: string): AppError {
  if (error instanceof AppError) return error;
  console.warn(`[error] ${fallbackMessage}: ${describeError(error)}`);
  return new AppError(fallbackMessage, error);
}
