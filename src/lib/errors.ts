export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function success<T>(data: T) {
  return Response.json({ data, error: null });
}

export function error(statusCode: number, message: string) {
  return Response.json({ data: null, error: message }, { status: statusCode });
}