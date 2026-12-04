export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message)
    this.name = 'ApiError'
  }
}

export const TOKEN_KEY = 'form-field-auth-token'

export function getStoredToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch { /* Session storage may be unavailable. */ }
}

interface RequestOptions extends RequestInit {
  authorization?: string | null
  params?: Record<string, string | number | boolean | undefined>
}

export async function requestWithHeaders<T>(endpoint: string, options: RequestOptions = {}): Promise<{ data: T; headers: Headers }> {
  const { params, headers, authorization, ...config } = options
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) search.append(key, String(value))
  }
  const url = search.size ? `${endpoint}${endpoint.includes('?') ? '&' : '?'}${search}` : endpoint
  const authRequest = endpoint.startsWith('/api/v1/auth/')
  const token = authRequest ? null : authorization === undefined ? getStoredToken() : authorization
  const requestHeaders = new Headers(headers)
  requestHeaders.set('X-Correlation-Id', crypto.randomUUID())
  if (config.body !== undefined && !(config.body instanceof FormData)) requestHeaders.set('Content-Type', 'application/json')
  if (token) requestHeaders.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(url, { ...config, headers: requestHeaders })
  } catch (error) {
    if (config.signal?.aborted) throw error
    throw new ApiError(0, 'Could not reach the server. Check your connection and try again.')
  }

  const body = response.status === 204 ? undefined : await response.text()
  const contentType = response.headers.get('Content-Type') ?? ''
  let data: unknown = body || undefined
  if (body && (contentType.includes('application/json') || contentType.includes('+json'))) {
    try { data = JSON.parse(body) } catch {
      if (response.ok) throw new ApiError(response.status, 'The server returned invalid JSON.')
      data = undefined
    }
  }
  if (!response.ok) {
    if (response.status === 401 && token) window.dispatchEvent(new CustomEvent('auth-expired', { detail: token }))
    const problem = data as { detail?: string; message?: string; title?: string } | undefined
    throw new ApiError(response.status,
      problem?.detail || problem?.message || problem?.title || response.statusText || 'Request failed', data)
  }
  return { data: data as T, headers: response.headers }
}

export async function request<T>(endpoint: string, options?: RequestOptions): Promise<T> {
  return (await requestWithHeaders<T>(endpoint, options)).data
}

const payload = (body: unknown) => body === undefined || body instanceof FormData ? body : JSON.stringify(body)

export const apiClient = {
  get: <T>(url: string, options?: RequestOptions) => request<T>(url, { ...options, method: 'GET' }),
  post: <T>(url: string, body?: unknown, options?: RequestOptions) => request<T>(url, { ...options, method: 'POST', body: payload(body) }),
  patch: <T>(url: string, body: unknown, options?: RequestOptions) => request<T>(url, { ...options, method: 'PATCH', body: payload(body) }),
  put: <T>(url: string, body: unknown, options?: RequestOptions) => request<T>(url, { ...options, method: 'PUT', body: payload(body) }),
  delete: <T>(url: string, options?: RequestOptions) => request<T>(url, { ...options, method: 'DELETE' }),
}
