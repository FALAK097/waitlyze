export class DestinationSyncError extends Error {
  constructor(code, message = code, { retryable = false } = {}) {
    super(message);
    this.name = "DestinationSyncError";
    this.code = code;
    this.retryable = retryable;
  }
}
