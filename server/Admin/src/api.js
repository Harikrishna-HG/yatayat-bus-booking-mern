// VITE_ variables are public: they end up in the browser bundle. Never put secrets in them.
// When unset, production builds call /api on their own domain.
const DEFAULT_BASE_URL = import.meta.env.DEV ? 'http://localhost:5000' : '';
const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// Calls the API and returns { data, headers }. Throws an ApiError with a message fit to show.
export const api = async (path, { method = 'GET', body, signal } = {}) => {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      credentials: 'include', // the session is an HttpOnly cookie
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Cannot reach the server. Please try again.', 0);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ApiError(data?.extraDetails || data?.message || 'Something went wrong. Please try again.', response.status);
  }
  return { data, headers: response.headers };
};
