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

export async function safe<A extends unknown[]>(
  fn: (...args: A) => Promise<Response>,
  ...args: A
): Promise<Response> {
  try {
    return await fn(...args);
  } catch (err) {
    if (err instanceof AppError) {
      return error(err.statusCode, err.message);
    }
    console.error("Unhandled error:", err);
    return error(500, "Internal server error");
  }
}