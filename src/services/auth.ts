import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
const TOKEN_KEY = 'mirex.auth.token';

export type AuthUser = {
  id?: string;
  name?: string;
  email: string;
};

export type AuthResult = {
  token: string;
  user: AuthUser;
};

async function readToken() {
  if (Platform.OS === 'web') {
    return globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

async function writeToken(token: string) {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

async function removeToken() {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

async function request<T>(path: string, body: object): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Не удалось подключиться к серверу');
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload?.message ?? payload?.error ?? 'Не удалось выполнить запрос';
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }

  return payload as T;
}

export async function getStoredToken() {
  return readToken();
}

export async function register(
  name: string,
  email: string,
  password: string,
): Promise<AuthResult> {
  const payload = await request<{
    token?: string;
    accessToken?: string;
    access_token?: string;
    user?: AuthUser;
  }>('/api/auth/register', { name, email, password });

  const token = payload.token ?? payload.accessToken ?? payload.access_token;
  if (!token) {
    throw new Error('Сервер не вернул токен авторизации');
  }

  await writeToken(token);
  return { token, user: payload.user ?? { email } };
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResult> {
  const payload = await request<{
    token?: string;
    accessToken?: string;
    access_token?: string;
    user?: AuthUser;
  }>('/api/auth/login', { email, password });

  const token = payload.token ?? payload.accessToken ?? payload.access_token;
  if (!token) {
    throw new Error('Сервер не вернул токен авторизации');
  }

  await writeToken(token);
  return { token, user: payload.user ?? { email } };
}

export async function logout() {
  await removeToken();
}
