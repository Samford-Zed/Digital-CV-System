import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../shared/errors/app-error.js';
export const notFound: RequestHandler = (req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'The requested resource was not found.'));
export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, _next) => {
  void _next;
  if (err instanceof ZodError) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted fields.', details: err.issues }, requestId: req.requestId });
  const known = err instanceof AppError ? err : undefined;
  if (!known) req.log?.error({ err, requestId: req.requestId }, 'Unhandled request error');
  const status = known?.status ?? 500;
  return res.status(status).json({ success: false, error: { code: known?.code ?? 'INTERNAL_ERROR', message: known?.message ?? 'An unexpected error occurred.' }, requestId: req.requestId });
};
