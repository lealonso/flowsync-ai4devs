const API_URL = import.meta.env.VITE_API_URL
if (!API_URL) {
  throw new Error(
    'VITE_API_URL no está definida. Copia frontend/.env.example a frontend/.env.',
  )
}

export interface User {
  id: number
  fullName: string | null
  email: string
  createdAt: string
  updatedAt: string
  initials: string
}

export interface AuthResult {
  user: User
  token: string
}

interface ApiErrorBody {
  message: string
  rule?: string
  field?: string
}

export class ApiError extends Error {
  messages: string[]

  constructor(messages: string[]) {
    super(messages.join(' '))
    this.name = 'ApiError'
    this.messages = messages
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`
  }

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError([
      'No se pudo conectar con el servidor. Intenta de nuevo.',
    ])
  }

  const body = await response.json().catch(() => null)

  if (!response.ok) {
    const errors: ApiErrorBody[] = body?.errors ?? []
    const messages =
      errors.length > 0
        ? errors.map((e) => e.message)
        : ['Ocurrió un error inesperado.']
    throw new ApiError(messages)
  }

  return (body?.data ?? body) as T
}

export function signup(input: {
  email: string
  password: string
  passwordConfirmation: string
}): Promise<AuthResult> {
  return request<AuthResult>('/api/v1/auth/signup', {
    method: 'POST',
    body: { fullName: null, ...input },
  })
}

export function login(input: {
  email: string
  password: string
}): Promise<AuthResult> {
  return request<AuthResult>('/api/v1/auth/login', {
    method: 'POST',
    body: input,
  })
}

export function fetchProfile(token: string): Promise<User> {
  return request<User>('/api/v1/account/profile', { token })
}

export function logout(token: string): Promise<void> {
  return request<void>('/api/v1/account/logout', { method: 'POST', token })
}
