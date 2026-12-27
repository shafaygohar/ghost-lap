/** Throw this to answer a request with "no", a reason, and a standard web status number. */
export class Refused extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, reason: string) {
    super(reason);
    this.statusCode = statusCode;
  }
}
