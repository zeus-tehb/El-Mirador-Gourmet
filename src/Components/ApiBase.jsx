const API_URL = process.env.REACT_APP_API_URL
  || (process.env.NODE_ENV === 'production' ? '' : 'http://127.0.0.1:8000/api');

export async function solicitarApi(ruta, opciones = {}) {
  if (!API_URL) {
    throw new Error('La API no está configurada para esta publicación. Define REACT_APP_API_URL con la URL pública de Laravel.');
  }

  const token = window.sessionStorage.getItem('mirador-api-token');
  const headers = { Accept: 'application/json' };

  if (opciones.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers: { ...headers, ...opciones.headers },
    body: opciones.body === undefined ? undefined : JSON.stringify(opciones.body),
  });
  const data = await response.json();

  if (!response.ok) {
    const validationMessage = data.errors
      ? Object.values(data.errors).flat()[0]
      : null;
    throw new Error(validationMessage || data.message || `Error HTTP ${response.status}`);
  }

  return data;
}

export function guardarTokenApi(token) {
  window.sessionStorage.setItem('mirador-api-token', token);
}

export function quitarTokenApi() {
  window.sessionStorage.removeItem('mirador-api-token');
}

export function tieneTokenApi() {
  return Boolean(window.sessionStorage.getItem('mirador-api-token'));
}
