// VITE_ variables are public: they end up in the browser bundle. Never put secrets in them.
// When unset, production builds call /api on their own domain.
const DEFAULT_BASE_URL = import.meta.env.DEV ? 'http://localhost:5000' : '';
const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// For plain links, such as the ticket download.
export const apiUrl = (path) => `${BASE_URL}${path}`;

// Calls the API and returns { data, headers }. Throws an ApiError with a message fit to show.
export const api = async (path, { method = 'GET', body, signal } = {}) => {
  let response;
  try {
    response = await fetch(apiUrl(path), {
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
    // 422 explains which field is wrong in extraDetails. Elsewhere it is a code for the program.
    const message = (response.status === 422 && data?.extraDetails) || data?.message;
    throw new ApiError(message || 'Something went wrong. Please try again.', response.status, data?.extraDetails);
  }
  return { data, headers: response.headers };
};

// Remembers answers for a few minutes. Only for public lists that rarely change: never for
// seats, bookings or payments.
const CACHE_MS = 5 * 60 * 1000;
const cache = new Map();

export const cachedApi = (path) => {
  const saved = cache.get(path);
  if (saved && Date.now() - saved.time < CACHE_MS) return saved.answer;
  const answer = api(path).catch((error) => {
    cache.delete(path);
    throw error;
  });
  cache.set(path, { time: Date.now(), answer });
  return answer;
};
