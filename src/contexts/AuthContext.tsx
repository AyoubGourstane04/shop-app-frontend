import { createContext, ReactNode, useEffect, useState } from "react";
import { AuthContextValue, LoginCredentials, AuthResult, RegisterFormData } from "../types/auth";
import { SessionRole, UserProfile } from "../types/user";
import { ApiError, getStoredToken, setStoredToken } from "../api/client";
import { authApi } from "../api/auth";
import { demoAccounts } from "../mocks/users";

export const AuthContext = createContext<AuthContextValue | null>(null)

interface AuthProviderProps{
  children: ReactNode
}

export function AuthProvider({children}: AuthProviderProps){
  const [user, setUser] = useState<UserProfile | null>(null)
  
  useEffect(() => {
    const token = getStoredToken()
    if(!token) return

    authApi
      .getProfile()
      .then(profile => {
        setUser(profile)
      })
      .catch(() => {
        setStoredToken(null)
        setUser(null)
      })
  }, [])

  const value: AuthContextValue = {
    user,
    isAuthenticated: Boolean(user),
    role: (user?.role ?? 'GUEST') as SessionRole,
    
    async login(credentials: LoginCredentials, _remember = false):Promise<AuthResult>{
      try{
        const response = await authApi.login(credentials)
        setStoredToken(response.token)
        setUser(response.user)
        return {success: true}
      } catch(error){
        const message = error instanceof ApiError ? error.message : 'Invalid email or password'
        return {success: false, error: message}
      }
    },
    
    async register(data: RegisterFormData):Promise<AuthResult>{
      try{
        const response = await authApi.register(data)
        setStoredToken(response.token)
        setUser(response.user)
        return {success: true}
      } catch(error){
        const message = error instanceof ApiError ? error.message : 'Registration failed. Check your details and try again.'
        return {success: false, error: message}
      }
    },

    logout(){
      setStoredToken(null)
      setUser(null)
    },

    // TODO: Add Backend put endpoints for updateProfile and changePassword
    updateProfile(updates: Partial<UserProfile>): AuthResult{
      if(!user) return {success: false, error: 'Sign in to update your profile.'}
      
      setUser({...user, ...updates})
      return {success: true}
    },

    changePassword(): AuthResult{
      return {success: true}
    },

    switchDevRole(role: SessionRole){
      if(role === 'GUEST'){
        setStoredToken(null)
        setUser(null)
      }else{
        setStoredToken(null)
        setUser(demoAccounts[role].profile)
      }
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>

}