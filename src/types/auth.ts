import type { SessionRole, UserProfile } from './user'

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterFormData extends LoginCredentials {
  firstName: string
  lastName: string
  phone?: string
}

export interface AuthResult { success: boolean; error?: string }

export interface AuthContextValue {
  user: UserProfile | null
  isAuthenticated: boolean
  role: SessionRole
  login: (credentials: LoginCredentials, remember?: boolean) => Promise<AuthResult>
  register: (data: RegisterFormData) => Promise<AuthResult>
  logout: () => void
  updateProfile: (updates: Partial<UserProfile>) => AuthResult
  changePassword: (current: string, next: string) => AuthResult
  switchDevRole: (role: SessionRole) => void
}
