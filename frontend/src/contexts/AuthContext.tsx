import React, { createContext, useContext, useState, useEffect } from 'react'
import { api } from '../services/api'

interface User {
  id: number
  email: string
  basic_credits: number
  pro_credits: number
  enterprise_credits: number
  total_credits: number
  is_active: boolean
  created_at: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string) => Promise<void>
  logout: () => void
  loadCredits: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAuth()
  }, [])

  // Check authentication status on app load
  const checkAuth = async () => {
    const token = localStorage.getItem('token')
    if (token) {
      try {
        const userData = await api.auth.me(token)
        setUser(userData)
        
        // Load credits after getting user data
        await loadCreditsForUser(token, userData)
      } catch (error) {
        console.error('Auth check failed:', error)
        localStorage.removeItem('token')
        setUser(null)
      }
    }
    setLoading(false)
  }

  // Load credits and update user
  const loadCreditsForUser = async (token: string, userData: any) => {
    try {
      const creditsData = await api.credits.get(token)
      setUser({
        ...userData,
        basic_credits: creditsData.basic_credits || 0,
        pro_credits: creditsData.pro_credits || 0,
        enterprise_credits: creditsData.enterprise_credits || 0,
        total_credits: creditsData.total_credits || 0
      })
    } catch (error) {
      console.error('Failed to load credits:', error)
    }
  }

  // Load credits function for manual refresh
  const loadCredits = async () => {
    const token = localStorage.getItem('token')
    if (token && user) {
      await loadCreditsForUser(token, user)
    }
  }

  // Login function
  const login = async (email: string, password: string) => {
    try {
      const response = await api.auth.login(email, password)
      const { access_token } = response
      
      localStorage.setItem('token', access_token)
      
      const userData = await api.auth.me(access_token)
      await loadCreditsForUser(access_token, userData)
      
    } catch (error) {
      console.error('Login failed:', error)
      throw error
    }
  }

  // Register function
  const register = async (email: string, password: string) => {
    try {
      await api.auth.register(email, password)
      await login(email, password)
    } catch (error) {
      console.error('Registration failed:', error)
      throw error
    }
  }

  // Logout function
  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    loadCredits
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
