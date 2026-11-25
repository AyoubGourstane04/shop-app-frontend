export type UserRole = 'CUSTOMER' | 'ADMIN'
export type SessionRole = 'GUEST' | UserRole

export interface UserProfile {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  role: UserRole
  avatarUrl?: string
}
