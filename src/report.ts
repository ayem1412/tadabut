/** Shows an error like an uncaught one, without stopping what called it. */
export function report(error: unknown): void {
  // jsdom, which the tests run in, has no reportError.
  if (typeof reportError === 'function') {
    reportError(error);
  } else {
    console.error(error);
  }
}
