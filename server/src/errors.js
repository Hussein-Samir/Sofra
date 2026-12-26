// Errors carry a machine-readable code. The client translates the code into Arabic or English.
export class AppError extends Error {
  constructor(status, code, message) { super(message || code); this.status = status; this.code = code; }
}
export const badRequest = (code) => new AppError(400, code);
export const unauthorized = (code = 'auth.required') => new AppError(401, code);
export const forbidden = (code = 'forbidden') => new AppError(403, code);
export const notFound = (code = 'not_found') => new AppError(404, code);
export const conflict = (code) => new AppError(409, code);
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
