import * as SecureStore from 'expo-secure-store';

// ── Producción (PANDORAXDN) ──
const BASE_URL = 'https://web-goranch.utvt.cloud/api';
// ── Local dev ──
// const BASE_URL = 'http://192.168.20.69:8000/api'; // LAN IP for Expo Go
// const BASE_URL = 'http://10.0.2.2:8000/api'; // Android emulator

const TOKEN_KEY = 'auth_token';

export async function getToken() {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setToken(token) {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function removeToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

async function request(method, path, body = null) {
  const token = await getToken();

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = { method, headers };
  if (body) {
    config.body = JSON.stringify(body);
  }

  const res = await fetch(`${BASE_URL}${path}`, config);

  if (res.status === 401) {
    await removeToken();
    throw { status: 401, message: 'No autorizado.' };
  }

  const data = await res.json();

  if (!res.ok) {
    throw { status: res.status, message: data.message || 'Error del servidor.', errors: data.errors };
  }

  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
};

export default api;
