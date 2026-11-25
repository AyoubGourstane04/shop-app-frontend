export class ApiError extends Error{
    constructor(
        public status: number,
        message: string,
        public details?: unknown
    ){
        super(message)
        this.name = 'ApiError'
    }
}

const TOKEN_KEY = 'form-field-auth-token'

export function getStoredToken(): string | null{
    try{
        return localStorage.getItem(TOKEN_KEY)
    }catch {
        return null
    }
}

export function setStoredToken(token: string | null){
    try{
        if(token){
            localStorage.setItem(TOKEN_KEY, token)
        }else{
            localStorage.removeItem(TOKEN_KEY)
        }
    }catch{}
}

interface RequestOptions extends RequestInit{
    params?: Record<string, string | number | boolean | undefined | unknown>
}

export async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T>{
    const {params, headers, ...customConfig} = options

    let url = endpoint

    if(params){
        const searchParams = new URLSearchParams()
        for(const [key, value] of Object.entries(params)){
            if(value !== undefined){
                searchParams.append(key, String(value))
            }
        }
        
        const queryString = searchParams.toString()
        if(queryString){
            url += (url.includes('?') ? '&' : '?') + queryString
        }
    }

    const token = getStoredToken()

    const requestHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Correlation-Id': crypto.randomUUID(),
        ...(headers as Record<string, string>),
    }

    if(token){
        requestHeaders['Authorization'] = `Bearer ${token}`
    }

    const response = await fetch(url, {
        ...customConfig,
        headers: requestHeaders,
    })

    if(response.status === 204 || response.headers.get('content-length') === '0'){
        return {} as T
    }

    let data: unknown
    const contentType = response.headers.get('Content-Type')
    if(contentType && contentType.includes('application/json')){
        data = await response.json().catch(() => null)
    }else{
        data = await response.text().catch(() => null)
    }

    if(!response.ok){
        const errorDetail = data as { detail?: string; message?: string; title?:string} | null
        const message = errorDetail?.detail || errorDetail?.message || errorDetail?.title || response.statusText || 'Request failed'
        throw new ApiError(response.status, message, data)
    }
    
    return data as T
}

export const apiClient = {
    get: <T>(url: string, options?: RequestOptions) => request<T>(url, {...options, method: 'GET'}),
    post: <T>(url: string, body?:unknown, options?: RequestOptions) => request<T>(url, {...options, method: 'POST', body: body ? JSON.stringify(body) : undefined}),
    put: <T>(url: string, body?:unknown, options?: RequestOptions) => request<T>(url, {...options, method: 'PUT', body: body ? JSON.stringify(body) : undefined}),
    delete: <T>(url: string, options?: RequestOptions) => request<T>(url, {...options, method: 'DELETE'}),
}