/**
 * Cliente HTTP de la API. Las cookies de sesión se envían en las mismas
 * peticiones, tanto si se abre el servidor como si se usa file://.
 */
const API_BASE =
  window.location.protocol === 'file:'
    ? 'http://localhost:3000/api'
    : `${window.location.origin}/api`;

async function request(
  path,
  { method = 'GET', body, redirectOnUnauthorized = true } = {},
) {
  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(
      'No se pudo conectar con el backend. Verifica que esté en ejecución (npm start) en http://localhost:3000.',
    );
  }

  if (response.status === 204) {
    return null;
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      payload?.error?.message ?? `La API respondió con estado ${response.status}.`;

    if (
      response.status === 401 &&
      redirectOnUnauthorized &&
      window.location.pathname !== '/login'
    ) {
      window.location.assign('/login');
      throw new Error('Tu sesión ha caducado. Inicia sesión de nuevo.');
    }

    const error = new Error(message);
    error.status = response.status;
    error.code = payload?.error?.code;
    throw error;
  }

  return payload;
}

export const authApi = {
  login: (credentials) =>
    request('/auth/login', {
      method: 'POST',
      body: credentials,
      redirectOnUnauthorized: false,
    }),
  me: () => request('/auth/me', { redirectOnUnauthorized: false }),
  logout: () => request('/auth/logout', { method: 'POST' }),
};

export const userApi = {
  list: async () => (await request('/users')).data,
  get: async (id) => (await request(`/users/${id}`)).data,
  create: async (user) =>
    (await request('/users', { method: 'POST', body: user })).data,
  update: async (id, user) =>
    (await request(`/users/${id}`, { method: 'PUT', body: user })).data,
  remove: (id) => request(`/users/${id}`, { method: 'DELETE' }),
  health: () => request('/health'),
};
