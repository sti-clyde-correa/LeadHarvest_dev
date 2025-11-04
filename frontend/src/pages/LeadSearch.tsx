import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api, getToken } from "../services/api"
import { Search, ArrowLeft, Users, MapPin, Building, Briefcase, Zap } from 'lucide-react'
import toast from 'react-hot-toast'

interface SearchFilters {
  industry: string
  role: string
  location: string
  company_size: string
  limit: number
}

export default function LeadSearch() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const searchQuery = location.state?.searchQuery
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<SearchFilters>({
    industry: '',
    role: '',
    location: '',
    company_size: '',
    limit: Math.min(100, user?.credits || 100)
  })
  const [searchResults, setSearchResults] = useState<any[]>([])

  // Parse search query and pre-populate filters
  useEffect(() => {
    if (searchQuery) {
      const parsedFilters = parseSearchQuery(searchQuery)
      setFilters(prev => ({
        ...prev,
        ...parsedFilters
      }))
      toast.success(`Search query loaded: "${searchQuery}"`)
    }
  }, [searchQuery])

  const parseSearchQuery = (query: string) => {
    const lowerQuery = query.toLowerCase()
    
    let industry = ''
    let role = ''
    let location = ''
    let companySize = ''
    
    // Extract industry
    if (lowerQuery.includes('saas') || lowerQuery.includes('software')) {
      industry = 'Software'
    } else if (lowerQuery.includes('tech') || lowerQuery.includes('technology')) {
      industry = 'Technology'
    } else if (lowerQuery.includes('marketing') || lowerQuery.includes('advertising')) {
      industry = 'Marketing'
    } else if (lowerQuery.includes('finance') || lowerQuery.includes('banking')) {
      industry = 'Finance'
    } else if (lowerQuery.includes('healthcare') || lowerQuery.includes('medical')) {
      industry = 'Healthcare'
    }
    
    // Extract role
    if (lowerQuery.includes('director')) {
      role = 'Director'
    } else if (lowerQuery.includes('vp') || lowerQuery.includes('vice president')) {
      role = 'VP'
    } else if (lowerQuery.includes('ceo') || lowerQuery.includes('chief')) {
      role = 'CEO'
    } else if (lowerQuery.includes('manager')) {
      role = 'Manager'
    } else if (lowerQuery.includes('head')) {
      role = 'Head'
    }
    
    // Extract company size
    if (lowerQuery.includes('startup') || lowerQuery.includes('small')) {
      companySize = '1-50'
    } else if (lowerQuery.includes('medium') || lowerQuery.includes('mid')) {
      companySize = '51-200'
    } else if (lowerQuery.includes('large') || lowerQuery.includes('enterprise')) {
      companySize = '201-1000'
    }
    
    // Extract location
    if (lowerQuery.includes('united states') || lowerQuery.includes('us') || lowerQuery.includes('usa')) {
      location = 'United States'
    } else if (lowerQuery.includes('europe') || lowerQuery.includes('eu')) {
      location = 'Europe'
    } else if (lowerQuery.includes('canada')) {
      location = 'Canada'
    }
    
    return {
      industry,
      role,
      location,
      company_size: companySize
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
		
	  const token = getToken()
      if (!token) {
        toast.error('Please log in to search')
        navigate('/login')
        return
      }
	  const searchFilters = {
        industry: filters.industry || undefined,
        role: filters.role || undefined, 
        location: filters.location || undefined,
        company_size: filters.company_size || undefined,
        limit: Math.min(filters.limit, user?.credits || 100)
      }
	  const response = await api.leads.search(searchFilters, "pro", searchFilters.limit || 50, token)
	        
      if (response.status === "completed") {
        setSearchResults(response.leads || [])
        // Save results for export
        localStorage.setItem("lastSearchResults", JSON.stringify(response.leads || []))
        toast.success(`Search completed! Found ${response.leads?.length || 0} leads.`)
      } else {
        toast.error('Search failed. Please try again.')
      }
    } catch (error: any) {
      console.error('Search error:', error)
      if (error.response?.status === 401) {
        toast.error('Please log in to search for leads')
        navigate('/login')
      } else if (error.response?.status === 402) {
        toast.error('You need credits to search for leads. Please purchase credits.')
        navigate('/dashboard')
      } else {
        toast.error(error.response?.data?.detail || 'Search failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (field: keyof SearchFilters, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }))
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Sticky Navigation with Glassmorphism */}
      <nav className="nav-glass sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center text-gray-600 hover:text-gray-900 mr-4 transition-colors duration-200"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </button>
              <h1 className="text-2xl font-bold text-gradient">Lead Search</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="glass-card px-4 py-2">
                <div className="flex items-center text-sm text-gray-600">
                  <Zap className="w-4 h-4 mr-2 text-primary-600" />
                  {user?.total_credits || 0} credits remaining
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="feature-card">
          <div className="mb-8">
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-primary-600 to-indigo-600 w-12 h-12 rounded-xl flex items-center justify-center mr-4 text-white">
                <Search className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-gray-900">Search for Leads</h2>
                <p className="text-gray-600">
                  Use the filters below to find your ideal leads. Each verified lead will cost 1 credit.
                </p>
                {searchQuery && (
                  <div className="mt-2 p-3 bg-primary-50 rounded-lg border border-primary-200">
                    <p className="text-sm text-primary-700">
                      <strong>Search query:</strong> "{searchQuery}"
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Industry Filter */}
            <div className="glass-card p-6">
              <div className="flex items-center mb-4">
                <Building className="w-5 h-5 text-primary-600 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900">Industry</h3>
              </div>
              <select
                value={filters.industry}
                onChange={(e) => handleFilterChange('industry', e.target.value)}
                className="input-field"
              >
                <option value="">Any Industry</option>
                <option value="Software">Software</option>
                <option value="Technology">Technology</option>
                <option value="Marketing">Marketing</option>
                <option value="Finance">Finance</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Education">Education</option>
                <option value="E-commerce">E-commerce</option>
                <option value="Consulting">Consulting</option>
              </select>
            </div>

            {/* Role Filter */}
            <div className="glass-card p-6">
              <div className="flex items-center mb-4">
                <Briefcase className="w-5 h-5 text-primary-600 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900">Job Title</h3>
              </div>
              <select
                value={filters.role}
                onChange={(e) => handleFilterChange('role', e.target.value)}
                className="input-field"
              >
                <option value="">Any Role</option>
                <option value="CEO">CEO</option>
                <option value="VP">VP</option>
                <option value="Director">Director</option>
                <option value="Manager">Manager</option>
                <option value="Head">Head</option>
                <option value="Lead">Lead</option>
                <option value="Senior">Senior</option>
              </select>
            </div>

            {/* Location Filter */}
            <div className="glass-card p-6">
              <div className="flex items-center mb-4">
                <MapPin className="w-5 h-5 text-primary-600 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900">Location</h3>
              </div>
              <select
                value={filters.location}
                onChange={(e) => handleFilterChange('location', e.target.value)}
                className="input-field"
              >
                <option value="">Any Location</option>
                <option value="United States">United States</option>
                <option value="Europe">Europe</option>
                <option value="Canada">Canada</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="Australia">Australia</option>
                <option value="Asia">Asia</option>
              </select>
            </div>

            {/* Company Size Filter */}
            <div className="glass-card p-6">
              <div className="flex items-center mb-4">
                <Users className="w-5 h-5 text-primary-600 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900">Company Size</h3>
              </div>
              <select
                value={filters.company_size}
                onChange={(e) => handleFilterChange('company_size', e.target.value)}
                className="input-field"
              >
                <option value="">Any Size</option>
                <option value="1-50">1-50 employees</option>
                <option value="51-200">51-200 employees</option>
                <option value="201-1000">201-1000 employees</option>
                <option value="1001-5000">1001-5000 employees</option>
                <option value="5000+">5000+ employees</option>
              </select>
            </div>

            {/* Results Limit */}
            <div className="glass-card p-6">
              <div className="flex items-center mb-4">
                <Search className="w-5 h-5 text-primary-600 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900">Number of Results</h3>
              </div>
              <input
                type="number"
                min="1"
                max={user?.credits || 100}
                value={filters.limit}
                onChange={(e) => handleFilterChange('limit', parseInt(e.target.value))}
                className="input-field"
                placeholder="Enter number of leads to find"
              />
              <p className="text-sm text-gray-500 mt-2">
                Maximum: {user?.credits || 100} (based on your available credits)
              </p>
            </div>

            {/* Submit Button */}
            <div className="flex justify-center">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary text-lg py-4 px-8 flex items-center"
              >
                {loading ? (
                  <div className="loading-spinner"></div>
                ) : (
                  <>
                    <Search className="w-5 h-5 mr-2" />
                    {searchQuery ? 'Search with Pre-filled Filters' : 'Start Search'}
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Search Results Section */}
          {searchResults.length > 0 && (
            <div className="mt-8">
              <div className="glass-card p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">
                  Found {searchResults.length} leads
                </h2>
                <div className="space-y-4">
                  {searchResults.map((lead, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <h3 className="font-semibold">{lead.first_name} {lead.last_name}</h3>
                      <p className="text-blue-600">{lead.title} at {lead.company_name}</p>
                      <p className="text-gray-600">Email: {lead.email}</p>
                      <p className="text-gray-600">Phone: {lead.phone}</p>
                      {lead.ai_opener && (
                        <div className="mt-2 p-2 bg-blue-50 rounded">
                          <p className="text-sm font-medium">AI Opener:</p>
                          <p className="text-sm">{lead.ai_opener}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
