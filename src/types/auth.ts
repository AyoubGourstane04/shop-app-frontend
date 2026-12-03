import type { SessionRole, UserProfile } from './user'
import type { PasswordChange, ProfilePatch } from '../api/auth'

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
  passwordChanged: boolean
  status: 'loading' | 'ready' | 'error'
  retry: () => void
  isAuthenticated: boolean
  role: SessionRole
  login: (credentials: LoginCredentials) => Promise<AuthResult>
  register: (data: RegisterFormData) => Promise<AuthResult>
  updateProfile: (changes: ProfilePatch) => Promise<void>
  changePassword: (changes: PasswordChange) => Promise<void>
  logout: () => void
}
