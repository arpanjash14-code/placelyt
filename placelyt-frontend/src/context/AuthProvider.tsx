import { useCallback, useEffect, useState, type ReactNode } from 'react'

import { AuthContext } from './AuthContext'
import { UNAUTHORIZED_EVENT } from '../services/api/apiClient'
import {
  login as loginRequest,
  loginDemo as loginDemoRequest,
  loginRecruiterDemo as loginRecruiterDemoRequest,
  register as registerRequest,
} from '../services/auth/authService'
import { getCurrentUser } from '../services/user/userService'

import type {
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
} from '../types/auth'
import type { User } from '../types/user'

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem('placelyt_token'),
  )
  const [user, setUser] = useState<User | null>(null)
  const [isInitializing, setIsInitializing] = useState<boolean>(
    () => localStorage.getItem('placelyt_token') !== null,
  )

  const logout = useCallback(() => {
    localStorage.removeItem('placelyt_token')
    setToken(null)
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const currentUser = await getCurrentUser()
    setUser(currentUser)
  }, [])

  useEffect(() => {
    let isMounted = true

    const hydrateSession = async () => {
      if (!token) {
        setUser(null)
        setIsInitializing(false)
        return
      }

      try {
        const currentUser = await getCurrentUser()
        if (isMounted) {
          setUser(currentUser)
        }
      } catch {
        if (isMounted) {
          localStorage.removeItem('placelyt_token')
          setToken(null)
          setUser(null)
        }
      } finally {
        if (isMounted) {
          setIsInitializing(false)
        }
      }
    }

    void hydrateSession()

    return () => {
      isMounted = false
    }
  }, [token])

  useEffect(() => {
    const handleUnauthorized = () => {
      logout()
    }

    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    }
  }, [logout])

  const establishSession = async (newToken: string) => {
    localStorage.setItem('placelyt_token', newToken)
    setToken(newToken)

    try {
      const currentUser = await getCurrentUser()
      setUser(currentUser)
    } catch (error) {
      logout()
      throw error
    }
  }

  const login = async (credentials: LoginRequest) => {
    const response = await loginRequest(credentials)
    await establishSession(response.token)
  }

  const loginDemo = async () => {
    const response = await loginDemoRequest()
    await establishSession(response.token)
  }

  const loginRecruiterDemo = async () => {
    const response = await loginRecruiterDemoRequest()
    await establishSession(response.token)
  }

  const register = async (
    userData: RegisterRequest,
  ): Promise<RegisterResponse> => {
    return await registerRequest(userData)
  }

  const value = {
    token,
    user,
    isAuthenticated: token !== null && user !== null,
    isInitializing,
    login,
    loginDemo,
    loginRecruiterDemo,
    register,
    logout,
    refreshUser,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}