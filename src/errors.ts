export class AidlcError extends Error {
  readonly exitCode: number;

  constructor(message: string, exitCode = 1) {
    super(message);
    this.name = "AidlcError";
    this.exitCode = exitCode;
  }
}
