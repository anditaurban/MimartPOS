const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://minimartpos-api.up.railway.app/api/v1";

const TOKEN_STORAGE_KEY = "minimart_pos_token";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

let onUnauthorizedCallback: (() => void) | null = null;

export function setOnUnauthorized(cb: (() => void) | null): void {
  onUnauthorizedCallback = cb;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthRedirect?: boolean } = {}
): Promise<T> {
  const { skipAuthRedirect, headers: customHeaders, body, ...rest } = options;
  const token = getStoredToken();

  const headers: Record<string, string> = {
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(customHeaders as Record<string, string> | undefined),
  };

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
    body,
  });

  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const code = (json?.code as string) || "HTTP_ERROR";
    let message = (json?.message as string) || `Permintaan gagal (${res.status}).`;
    const details = json?.details;

    if (Array.isArray(details) && details.length > 0) {
      const firstDetail = details[0] as { path?: string; message?: string };
      if (firstDetail?.message) {
        message = firstDetail.path
          ? `${firstDetail.path}: ${firstDetail.message}`
          : firstDetail.message;
      }
    }

    if (res.status === 401 && !skipAuthRedirect) {
      setStoredToken(null);
      onUnauthorizedCallback?.();
    }

    throw new ApiError(res.status, code, message, details);
  }

  return (json ?? {}) as T;
}
