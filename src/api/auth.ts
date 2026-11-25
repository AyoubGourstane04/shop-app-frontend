import { LoginCredentials, RegisterFormData } from "../types/auth";
import { UserProfile } from "../types/user";
import { apiClient } from "./client";

export interface AuthResponse{
    token: string,
    user: UserProfile
}

export const authApi = {
    login: (credentials: LoginCredentials): Promise<AuthResponse> => {
        return apiClient.post<AuthResponse>('/api/v1/auth/login', credentials)
    },

    register: (data: RegisterFormData): Promise<AuthResponse> => {
        return apiClient.post<AuthResponse>('/api/v1/auth/register', data)
    },

    getProfile: (): Promise<UserProfile> => {
        return apiClient.get<UserProfile>('/api/v1/users/me')
    },
}