import type { UserProfile, UserRole } from '../types/user'

interface DemoAccount { profile: UserProfile; password: string }

export const demoAccounts: Record<UserRole, DemoAccount> = {
  CUSTOMER: {
    profile: { id: 'alex', email: 'customer@formfield.store', firstName: 'Alex', lastName: 'Vance', phone: '+1 212 555 0148', role: 'CUSTOMER' },
    password: 'password123',
  },
  ADMIN: {
    profile: { id: 'elena', email: 'admin@formfield.store', firstName: 'Elena', lastName: 'Rostova', role: 'ADMIN' },
    password: 'admin123',
  },
}
