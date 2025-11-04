const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// API service with proper error handling and all endpoints
const api = {
  // Auth endpoints
  auth: {
    register: async (email: string, password: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Registration failed' }))
        throw new Error(error.detail || 'Registration failed')
      }
      return response.json()
    },
    
    login: async (email: string, password: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Login failed' }))
        throw new Error(error.detail || 'Login failed')
      }
      return response.json()
    },
    
    me: async (token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to get user info' }))
        throw new Error(error.detail || 'Failed to get user info')
      }
      return response.json()
    }
  },
  
  // Lead endpoints - Updated to match backend
  leads: {
    search: async (filters: any, creditType: string = 'pro', maxResults: number = 50, token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/leads/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          filters: filters,
          credit_type: creditType,
          max_results: maxResults
        })
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Lead search failed' }))
        throw new Error(error.detail || 'Lead search failed')
      }
      return response.json()
    }
  },
  
  // Credits endpoints - Fixed path
  credits: {
    get: async (token: string) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/credits/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'Failed to get credits' }))
        throw new Error(error.detail || 'Failed to get credits')
      }
      return response.json()
    }
  }
}

// Helper function to get auth token
const getToken = () => localStorage.getItem('token')

// Use named export to match the import in AuthContext
export { api, getToken }

export const exportLeads = async (leads: any[], creditType: string, format: string = 'csv') => {
  const token = getToken()
  if (!token) throw new Error('No authentication token')

  const response = await fetch(`${API_BASE_URL}/api/v1/leads/export`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      leads: leads,
      credit_type: creditType,
      format: format
    })
  })

  if (!response.ok) {
    throw new Error('Export failed')
  }

  // Create download
  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `leadharvest_${creditType}_leads.csv`
  document.body.appendChild(a)
  a.click()
  window.URL.revokeObjectURL(url)
  document.body.removeChild(a)
}
