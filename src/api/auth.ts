import type { ShippingInformation } from '../types/checkout'
import type { LoginCredentials, RegisterFormData } from "../types/auth";
import type { UserProfile } from "../types/user";
import { apiClient } from "./client";

export interface AuthResponse{
    token: string,
    user: UserProfile
}

export type ProfilePatch = { firstName?: string; lastName?: string; phone?: string | null }
export type PasswordChange = { currentPassword: string; newPassword: string }
export const profileEditingEnabled = import.meta.env.VITE_PROFILE_EDITING_ENABLED !== 'false'
export const passwordChangesEnabled = import.meta.env.VITE_ACCOUNT_SECURITY_FORM_ENABLED !== 'false'
export type AddressWrite = ShippingInformation & { primary: boolean }
export type AddressResponse = AddressWrite & { id: string }

export interface AccountSettingsContract {
    updateProfile(changes: ProfilePatch): Promise<UserProfile>
    changePassword(request: { currentPassword: string; newPassword: string }): Promise<void>
    getAddresses(): Promise<AddressResponse[]>
    createAddress(request: AddressWrite): Promise<AddressResponse>
    updateAddress(id: string, request: AddressWrite): Promise<AddressResponse>
    deleteAddress(id: string): Promise<void>
}

export const authApi = {
    login: (credentials: LoginCredentials): Promise<AuthResponse> => {
        return apiClient.post<AuthResponse>('/api/v1/auth/login', credentials)
    },

    register: (data: RegisterFormData): Promise<AuthResponse> => {
        return apiClient.post<AuthResponse>('/api/v1/auth/register', data)
    },

    getProfile: (signal?: AbortSignal): Promise<UserProfile> => {
        return apiClient.get<UserProfile>('/api/v1/users/me', { signal })
    },
    updateProfile: (changes: ProfilePatch, token: string): Promise<UserProfile> =>
        apiClient.patch<UserProfile>('/api/v1/users/me', changes, { authorization: token }),
    changePassword: (changes: PasswordChange, token: string): Promise<void> =>
        apiClient.post<void>('/api/v1/users/me/password', changes, { authorization: token }),
}
