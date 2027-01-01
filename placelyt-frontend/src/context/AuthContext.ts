import { createContext } from 'react'
import type {
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
} from '../types/auth'
import type { User } from '../types/user'

export interface AuthContextType {
  token: string | null
  user: User | null
  isAuthenticated: boolean
  isInitializing: boolean
  login: (credentials: LoginRequest) => Promise<void>
  loginDemo: () => Promise<void>
  loginRecruiterDemo: () => Promise<void>
  register: (userData: RegisterRequest) => Promise<RegisterResponse>
  logout: () => void
  refreshUser: () => Promise<void>
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
)