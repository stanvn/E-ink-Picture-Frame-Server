const DEFAULT_BASE_URL = 'http://localhost:4000';

function buildUrl(path) {
  const base = import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL;
  return `${base}${path}`;
}

function hasContentTypeHeader(headers = {}) {
  return Object.keys(headers).some((key) => key.toLowerCase() === 'content-type');
}

async function request(path, options = {}) {
  const init = { ...options };
  const isFormDataBody = init.body instanceof FormData;
  const headers = { ...(init.headers || {}) };

  if (!isFormDataBody && init.body !== undefined && !hasContentTypeHeader(headers)) {
    headers['Content-Type'] = 'application/json';
  }

  if (isFormDataBody && hasContentTypeHeader(headers)) {
    // Let fetch set the boundary automatically when using FormData
    for (const key of Object.keys(headers)) {
      if (key.toLowerCase() === 'content-type') {
        delete headers[key];
      }
    }
  }

  init.headers = headers;

  if (!isFormDataBody && init.body !== undefined && typeof init.body !== 'string') {
    init.body = JSON.stringify(init.body);
  }

  const response = await fetch(buildUrl(path), init);

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ message: response.statusText }));
    const error = new Error(errorBody.error?.message || errorBody.message || 'Request failed');
    error.status = response.status;
    error.details = errorBody.error ?? errorBody;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);
  return data;
}

export function get(path, options) {
  return request(path, { method: 'GET', ...options });
}

export function post(path, body, options) {
  return request(path, {
    method: 'POST',
    body: body ?? undefined,
    ...options
  });
}

export function put(path, body, options) {
  return request(path, {
    method: 'PUT',
    body: body ?? undefined,
    ...options
  });
}

export function del(path, options) {
  return request(path, { method: 'DELETE', ...options });
}
