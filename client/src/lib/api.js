// Chiamate REST. Il token di login è tenuto qui e salvato in localStorage.
const TOKEN_KEY = 'qd_token';
let token = localStorage.getItem(TOKEN_KEY);

export const getToken = () => token;

export function setToken(value) {
  token = value;
  if (value) localStorage.setItem(TOKEN_KEY, value);
  else localStorage.removeItem(TOKEN_KEY);
}

/** Restituisce il JSON della risposta; in caso di errore lancia un Error con `status`. */
export async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Errore');
    error.status = response.status;
    throw error;
  }
  return data;
}
