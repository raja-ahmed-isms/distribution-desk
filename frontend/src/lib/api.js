const API = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
let csrfToken = null;
let csrfPromise = null;
async function refreshCsrf() {
  if (!csrfPromise) {
    csrfPromise = fetch(`${API}/auth/csrf`, { credentials: 'include', headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(async response => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.csrfToken) throw new Error('Could not establish a security token. Refresh the page and try again.');
        csrfToken = data.csrfToken;
        return csrfToken;
      }).finally(() => { csrfPromise = null; });
  }
  return csrfPromise;
}
export async function api(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { Accept: 'application/json', ...(options.headers || {}) };
  let body = options.body;
  if (body !== undefined && typeof body !== 'string' && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'; body = JSON.stringify(body);
  } else if (typeof body === 'string' && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    headers['X-CSRF-Token'] = csrfToken || await refreshCsrf();
    if (!csrfToken) headers['X-CSRF-Token'] = await refreshCsrf();
  }
  const response = await fetch(`${API}${path}`, { ...options, method, body, headers, credentials: 'include', cache: 'no-store', redirect: 'error' });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (response.status === 403 && /token/i.test(data.error || '')) { csrfToken = null; }
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  if (data.csrfToken) csrfToken = data.csrfToken;
  return data;
}
export const getCsrf = refreshCsrf;
