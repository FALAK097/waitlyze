/** Explicit input failures remain distinguishable from programming/network TypeErrors. */
export class InputValidationError extends TypeError {
  constructor(message) {
    super(message);
    this.name = "InputValidationError";
    this.code = "INVALID_REQUEST";
  }
}
