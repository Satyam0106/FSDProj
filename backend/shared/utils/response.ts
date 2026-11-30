import { Response } from 'express';

export function sendSuccess<T>(
  res: Response,
  data?: T,
  message = 'Operation successful',
  statusCode = 200
): Response {
  return res.status(statusCode).json({
    success: true,
    data: data !== undefined ? data : {},
    message,
  });
}

export function sendError(
  res: Response,
  code: string,
  message: string,
  statusCode = 400,
  details?: unknown
): Response {
  const errorObj: Record<string, unknown> = {
    code,
    message,
  };
  if (details !== undefined) {
    errorObj.details = details;
  }

  return res.status(statusCode).json({
    success: false,
    error: errorObj,
  });
}
