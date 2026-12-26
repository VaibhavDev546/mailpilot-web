import * as SecureStore from 'expo-secure-store';
import { API_URL } from '@/constants';

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const TOKEN_KEY = 'mailpilot_api_token';
const REFRESH_TOKEN_KEY = 'mailpilot_refresh_token';
export const AUTH_CHANGED_EVENT = 'mailpilot:auth-change';

/** Backend session/API token. Stored in SecureStore only. Provider (Gmail) tokens never reach the app. */
export const tokenStore = {
  get: () => SecureStore.getItemAsync(TOKEN_KEY),
  getRefresh: () => SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  set: (accessToken: string) => SecureStore.setItemAsync(TOKEN_KEY, accessToken),
  setTokens: async (accessToken: string, refreshToken: string) => {
    await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
  },
  clear: async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  },
};

type Opts = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown; form?: FormData };
type Page<T> = { data: T[]; meta: { page: number; pageSize: number; total: number; totalPages: number } };
type TokenResponse = { accessToken: string; refreshToken: string };
let refreshTask: Promise<string | null> | undefined;

function apiPath(path: string) {
  return path === '/health' ? path : `/api/v1${path}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unwrap(payload: unknown): unknown {
  return isRecord(payload) && Object.prototype.hasOwnProperty.call(payload, 'data') ? payload.data : payload;
}

async function request(path: string, opts: Opts): Promise<{ response: Response; payload?: unknown }> {
  const token = await tokenStore.get();
  let response = await send(path, opts, token ?? undefined);
  if (response.status === 401 && path !== '/auth/login' && path !== '/auth/refresh') {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) response = await send(path, opts, refreshedToken);
  }
  if (!response.ok) throw await readError(response);
  if (response.status === 204) return { response };
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) return { response, payload: await response.json() };
  return { response, payload: await response.text() };
}

async function send(path: string, opts: Opts, token?: string): Promise<Response> {
  if (!API_URL) throw new ApiError('Backend URL is not configured. Set VITE_API_URL and restart the web app.');
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    return await fetch(`${API_URL}${apiPath(path)}`, {
      method: opts.method ?? 'GET',
      headers,
      body,
      signal: controller.signal,
    });
  } catch (error) {
    if (controller.signal.aborted) throw new ApiError('The request timed out while waiting for the backend.');
    throw new ApiError(`Cannot reach the backend at ${API_URL}. Check your network and the API URL.`);
  } finally {
    clearTimeout(timer);
  }
}

async function readError(response: Response): Promise<ApiError> {
  let message = `Request failed (${response.status})`;
  try {
    const payload: unknown = await response.json();
    if (isRecord(payload) && isRecord(payload.error) && typeof payload.error.message === 'string') message = payload.error.message;
  } catch {
    // Keep the HTTP status message when the server does not return JSON.
  }
  return new ApiError(message, response.status);
}

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshTask) {
    refreshTask = (async () => {
      const refreshToken = await tokenStore.getRefresh();
      if (!refreshToken) return null;
      const response = await send('/auth/refresh', { method: 'POST', body: { refreshToken } });
      if (!response.ok) {
        if (response.status === 401) {
          await tokenStore.clear();
          window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
          return null;
        }
        throw await readError(response);
      }
      const result = unwrap(await response.json()) as Partial<TokenResponse> | null;
      if (!result || typeof result.accessToken !== 'string' || typeof result.refreshToken !== 'string') {
        throw new ApiError('The backend returned invalid refreshed credentials.');
      }
      await tokenStore.setTokens(result.accessToken, result.refreshToken);
      return result.accessToken;
    })().finally(() => { refreshTask = undefined; });
  }
  return refreshTask;
}

export async function login(email: string, password: string): Promise<void> {
  const response = await send('/auth/login', { method: 'POST', body: { email, password } });
  if (!response.ok) throw await readError(response);
  const result = unwrap(await response.json()) as Partial<TokenResponse> | null;
  if (!result || typeof result.accessToken !== 'string' || typeof result.refreshToken !== 'string') {
    throw new ApiError('The backend returned invalid authentication credentials.');
  }
  await tokenStore.setTokens(result.accessToken, result.refreshToken);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export async function register(email: string, password: string): Promise<void> {
  const response = await send('/auth/register', { method: 'POST', body: { email, password } });
  if (!response.ok) throw await readError(response);
  const result = unwrap(await response.json()) as Partial<TokenResponse> | null;
  if (!result || typeof result.accessToken !== 'string' || typeof result.refreshToken !== 'string') {
    throw new ApiError('The backend returned invalid authentication credentials.');
  }
  await tokenStore.setTokens(result.accessToken, result.refreshToken);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export async function getRegistrationStatus(): Promise<{ registrationAvailable: boolean }> {
  const response = await send('/auth/registration-status', {});
  if (!response.ok) throw await readError(response);
  const result = unwrap(await response.json()) as Partial<{ registrationAvailable: boolean }> | null;
  if (!result || typeof result.registrationAvailable !== 'boolean') {
    throw new ApiError('The backend returned an invalid registration status.');
  }
  return { registrationAvailable: result.registrationAvailable };
}

export async function http<T>(path: string, opts: Opts = {}): Promise<T> {
  const { response, payload } = await request(path, opts);
  if (response.status === 204) return undefined as T;
  return unwrap(payload) as T;
}

export async function httpPage<T>(path: string): Promise<Page<T>> {
  const { payload } = await request(path, {});
  if (!isRecord(payload) || !Array.isArray(payload.data) || !isRecord(payload.meta)) {
    throw new ApiError(`The backend returned an invalid paginated response for ${path}.`);
  }
  const { page, pageSize, total, totalPages } = payload.meta;
  if (![page, pageSize, total, totalPages].every((n) => typeof n === 'number')) {
    throw new ApiError(`The backend returned invalid pagination metadata for ${path}.`);
  }
  return {
    data: payload.data as T[],
    meta: { page, pageSize, total, totalPages } as Page<T>['meta'],
  };
}

export async function httpText(path: string): Promise<string> {
  const { payload } = await request(path, {});
  if (typeof payload !== 'string') throw new ApiError(`The backend returned an invalid text response for ${path}.`);
  return payload;
}
