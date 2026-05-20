export class AppError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = 'AppError';
  }
}

export function ok<T>(data: T): Response {
  return Response.json({ data, error: null });
}

export function err(statusCode: number, message: string): Response {
  return Response.json({ data: null, error: message }, { status: statusCode });
}

export function handleError(e: unknown): Response {
  if (e instanceof AppError) return err(e.statusCode, e.message);
  if (e instanceof Error && e.name === 'ZodError') return err(400, 'validation_error');
  console.error(e);
  return err(500, 'internal_server_error');
}
