const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3333';

export type User = {
  id: number;
  fullName: string | null;
  email: string;
  createdAt: string;
  updatedAt: string;
  initials: string;
};

type AuthResponse = { user: User; token: string };

type ApiErrorPayload = {
  errors: Array<{ field?: string; message: string; rule?: string }>;
};

export class ApiError extends Error {
  fieldErrors: Record<string, string>;

  constructor(message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor. Inténtalo de nuevo.',
    );
  }

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status >= 500) {
      throw new ApiError('Ocurrió un error inesperado. Inténtalo de nuevo.');
    }

    const payload = body as ApiErrorPayload | null;
    const errors = payload?.errors ?? [];
    const fieldErrors: Record<string, string> = {};
    for (const e of errors) {
      if (e.field) fieldErrors[e.field] = e.message;
    }
    const message =
      errors[0]?.message ?? 'Ocurrió un error inesperado. Inténtalo de nuevo.';
    throw new ApiError(message, fieldErrors);
  }

  return (body as { data: T }).data;
}

export function signup(payload: {
  fullName: string | null;
  email: string;
  password: string;
  passwordConfirmation: string;
}) {
  return request<AuthResponse>('/api/v1/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function login(payload: { email: string; password: string }) {
  return request<AuthResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function getProfile(token: string) {
  return request<User>('/api/v1/account/profile', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function logout(token: string) {
  return fetch(`${API_BASE_URL}/api/v1/account/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => undefined);
}

const FRIENDLY_MESSAGES: Record<string, string> = {
  'Invalid user credentials': 'Correo o contraseña incorrectos.',
};

export function getFriendlyMessage(error: ApiError): string {
  return FRIENDLY_MESSAGES[error.message] ?? error.message;
}
