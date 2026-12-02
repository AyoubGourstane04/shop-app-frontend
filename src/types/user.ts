export type UserRole = 'CUSTOMER' | 'ADMIN'
export type SessionRole = 'GUEST' | UserRole

export interface UserProfile {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string | null
  role: UserRole
  avatarUrl?: string
}
