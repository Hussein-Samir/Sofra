const BASE = (import.meta.env.VITE_API_URL || '') + '/api';

export class ApiError extends Error {
  constructor(status, body) { super(body?.error || 'error'); this.status = status; this.code = body?.error || 'internal'; this.issues = body?.issues || []; this.details = body?.details; }
}

async function request(method, path, body, form) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method, credentials: 'include',
      headers: body && !form ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? (form ? body : JSON.stringify(body)) : undefined,
    });
  } catch { throw new ApiError(0, { error: 'network' }); }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}
export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b ?? {}),
  patch: (p, b) => request('PATCH', p, b),
  put: (p, b) => request('PUT', p, b),
  upload: (file) => { const f = new FormData(); f.append('file', file); return request('POST', '/uploads', f, true); },
};

/** Turn an ApiError into a message in the current language. `issues` become field messages. */
export function errorText(err, t) {
  if (!err) return '';
  if (err.code === 'validation' && err.issues?.length) return err.issues.map((i) => t(i.message, {}, i.message)).join(' · ');
  return t('api.' + err.code, {}, t('api.internal'));
}
export const fieldErrors = (err, t) => Object.fromEntries((err?.issues || []).map((i) => [i.path, t(i.message, {}, i.message)]));
