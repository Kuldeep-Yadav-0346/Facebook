import axios from 'axios';

const DEFAULT_API_BASE = '/v1';

export const getApiBaseUrl = () => {
  const configured = process.env.REACT_APP_API_URL?.trim();
  return configured || DEFAULT_API_BASE;
};

export const getBackendOrigin = () => {
  const configured = process.env.REACT_APP_API_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    try {
      return new URL(configured).origin;
    } catch {
      return '';
    }
  }
  return process.env.REACT_APP_SOCKET_URL?.trim() || '';
};

/**
 * Validates URLs before rendering them in img/video/audio/a elements
 * to prevent javascript: or unsafe data: URI injection.
 */
export const isSafeUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return false;
  const trimmed = value.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (trimmed.startsWith('blob:')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const resolveMediaUrl = (mediaPath) => {
  if (!isSafeUrl(mediaPath)) return '';
  const trimmed = mediaPath.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  const origin = getBackendOrigin();
  return origin ? `${origin}${trimmed}` : trimmed;
};

let onUnauthorizedHandler = null;

export const registerUnauthorizedHandler = (handler) => {
  onUnauthorizedHandler = typeof handler === 'function' ? handler : null;
};

export const extractApiError = (error) => {
  if (error?.isNormalizedApiError) return error;

  const status = error?.response?.status ?? null;
  const data = error?.response?.data ?? null;
  const message =
    data?.message ||
    data?.error ||
    (status === 401
      ? 'Your session has expired. Please log in again.'
      : error?.message || 'An unexpected network error occurred.');

  const fieldErrors =
    data?.fieldErrors && typeof data.fieldErrors === 'object' ? data.fieldErrors : null;

  return {
    isNormalizedApiError: true,
    status,
    message,
    fieldErrors,
    data,
  };
};

const AxiosClient = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

AxiosClient.interceptors.request.use(
  (config) => {
    if (config.data instanceof FormData && config.headers) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(extractApiError(error))
);

AxiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = extractApiError(error);
    const requestUrl = error?.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/user/auth/login') ||
      requestUrl.includes('/user/auth/signup') ||
      requestUrl.includes('/user/auth/me');

    if (normalized.status === 401 && !isAuthEndpoint && onUnauthorizedHandler) {
      onUnauthorizedHandler(normalized);
    }

    return Promise.reject(normalized);
  }
);

export default AxiosClient;
