import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api, getToken } from '../services/api'
import { Search, Download, LogOut, Plus, AlertCircle, Zap, TrendingUp, Users, Shield, Target, DollarSign, Clock, Award, BarChart3 } from 'lucide-react'
import toast from 'react-hot-toast'

interface SearchQuery {
  id: number
  status: string
  total_leads_found: number
  valid_leads_count: number
  credits_used: number
  created_at: string
}

export default function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [recentSearches, setRecentSearches] = useState<SearchQuery[]>([])
  const [loading, setLoading] = useState(false)
  const [exportLoading, setExportLoading] = useState(false)

  useEffect(() => {
    fetchRecentSearches()
  }, [])

  const fetchRecentSearches = async () => {
    try {
      setRecentSearches([])
    } catch (error) {
      console.error('Failed to fetch recent searches:', error)
    }
  }

  // Calculate total credits across all tiers
  const totalCredits = (user?.basic_credits || 0) + (user?.pro_credits || 0) + (user?.enterprise_credits || 0)

  // Determine user's highest tier
  const getUserTier = () => {
    if (user?.enterprise_credits > 0) return 'enterprise'
    if (user?.pro_credits > 0) return 'pro'
    if (user?.basic_credits > 0) return 'basic'
    return 'none'
  }

  const handleStartSearch = () => {
    if (totalCredits <= 0) {
      toast.error('You need credits to search for leads. Please purchase credits.')
      return
    }
    navigate('/search')
  }

  const handleBuyCredits = async () => {
    setLoading(true)
    try {
      toast('Payment Integration Coming Soon!', {
        duration: 5000,
      })
      
      const buyCredits = confirm(
        `Credit Packages Available:\n\n` +
        `Starter Pack: $49 - 25 basic credits\n` +
        `Pro Pack: $149 - 100 pro credits\n` +
        `Enterprise: $499 - 500 enterprise credits\n\n` +
        `Click OK to proceed with payment setup, or Cancel to return.`
      )
      
      if (buyCredits) {
        toast.success('Payment system integration in progress! Contact support for manual credit purchase.')
      }
    } catch (error) {
      toast.error('Unable to process payment. Please contact support.')
    } finally {
      setLoading(false)
    }
  }

  const handleExportAllData = async () => {
    setExportLoading(true)
    try {
      // Get the last search results from localStorage
      const savedResults = localStorage.getItem("lastSearchResults")
      if (!savedResults) {
        toast.error("No search results found. Please search for leads first!")
        setExportLoading(false)
        return
      }

      const leads = JSON.parse(savedResults)
      if (leads.length === 0) {
        toast.error("No leads to export. Please search for leads first!")
        setExportLoading(false)
        return
      }

      // Determine user tier for export
      const userTier = getUserTier()
      
      // Create tier-specific CSV headers
      let headers = []
      if (userTier === 'enterprise') {
        headers = [
          "Name", "Title", "Company", "Email", "Phone", "Location", 
          "AI_Opener", "Lead_Score", "Buying_Intent", "Engagement_Level", 
          "Growth_Signals", "Email_Channel", "LinkedIn_Channel", "Phone_Channel",
          "Company_Intelligence", "Enhancement_Level", "AI_Model_Used"
        ]
      } else if (userTier === 'pro') {
        headers = [
          "Name", "Title", "Company", "Email", "Phone", "Location",
          "AI_Opener", "Lead_Score", "Email_Sequence_1", "Email_Sequence_2", 
          "Email_Sequence_3", "Company_Analysis", "Enhancement_Level"
        ]
      } else {
        headers = [
          "Name", "Title", "Company", "Email", "Phone", "Location", "AI_Opener"
        ]
      }

      // Extract tier-specific data from leads
      const csvRows = leads.map(lead => {
        const baseData = [
          `${lead.first_name || ''} ${lead.last_name || ''}`.trim(),
          lead.title || '',
          lead.company_name || '',
          lead.email || '',
          lead.phone || '',
          lead.location || '',
          lead.ai_opener || ''
        ]

        if (userTier === 'basic') return baseData

        const proData = [
          ...baseData,
          lead.lead_score || '',
          (lead.email_sequence && lead.email_sequence[0]) || '',
          (lead.email_sequence && lead.email_sequence[1]) || '',
          (lead.email_sequence && lead.email_sequence[2]) || '',
          JSON.stringify(lead.company_intelligence || {}),
          lead.enhancement_level || ''
        ]

        if (userTier === 'pro') return proData

        // Enterprise data
        return [
          ...baseData,
          lead.lead_score || '',
          lead.intent_signals?.buying_intent || '',
          lead.intent_signals?.engagement_level || '',
          (lead.intent_signals?.growth_signals || []).join('; '),
          lead.multi_channel_sequence?.email || '',
          lead.multi_channel_sequence?.linkedin || '',
          lead.multi_channel_sequence?.phone || '',
          JSON.stringify(lead.company_intelligence || {}),
          lead.enhancement_level || '',
          lead.ai_model_used || ''
        ]
      })

      // Create CSV content
      const csvContent = [
        headers.join(','),
        ...csvRows.map(row => 
          row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(',')
        )
      ].join('\n')

      // Download CSV
      downloadCSV(csvContent, `leadharvest_${userTier}_${leads.length}_leads.csv`)
      toast.success(`Exported ${leads.length} leads with ${headers.length} ${userTier} tier columns!`)

    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export data. Please search for leads first!')
    } finally {
      setExportLoading(false)
    }
  }

  const downloadCSV = (csvContent: string, filename: string) => {
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    window.URL.revokeObjectURL(url)
    document.body.removeChild(a)
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const quickActions = [
    {
      icon: Search,
      title: 'Find Qualified Leads',
      description: 'Discover decision-makers with 95%+ email accuracy',
      onClick: handleStartSearch,
      gradient: 'from-blue-500 to-indigo-600',
      benefit: '3x higher conversion rates'
    },
    {
      icon: Download,
      title: 'Export Your Data',
      description: 'Download leads as CSV with tier-specific enhancements',
      onClick: handleExportAllData,
      gradient: 'from-indigo-500 to-purple-600',
      benefit: 'Seamless workflow integration'
    },
    {
      icon: Plus,
      title: 'Get More Credits',
      description: 'Scale your lead generation with more credits',
      onClick: handleBuyCredits,
      gradient: 'from-purple-500 to-pink-600',
      benefit: 'Verified leads starting at $1.49 each'
    }
  ]

  const statsData = [
    {
      icon: Users,
      value: totalCredits,
      label: 'Total Credits',
      gradient: 'from-blue-500 to-indigo-600',
      description: `${getUserTier()} tier active`
    },
    {
      icon: Target,
      value: user?.basic_credits || 0,
      label: 'Basic Credits',
      gradient: 'from-green-500 to-emerald-600',
      description: '$2.00 per lead'
    },
    {
      icon: Zap,
      value: user?.pro_credits || 0,
      label: 'Pro Credits',
      gradient: 'from-purple-500 to-pink-600',
      description: '$1.49 per lead'
    },
    {
      icon: Shield,
      value: user?.enterprise_credits || 0,
      label: 'Enterprise Credits',
      gradient: 'from-indigo-500 to-purple-600',
      description: '$1.00 per lead'
    }
  ]

  const tierFeatures = {
    basic: ['Basic contact info', 'AI-generated openers', 'Email verification'],
    pro: ['Everything in Basic', 'Lead scoring', 'Email sequences', 'Company analysis'],
    enterprise: ['Everything in Pro', 'Multi-channel outreach', 'Company intelligence', 'Intent signals', 'Advanced AI model']
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                LeadHarvest
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="bg-gray-100 px-4 py-2 rounded-lg">
                <div className="flex items-center text-sm text-gray-600">
                  <Zap className="w-4 h-4 mr-2 text-blue-600" />
                  {totalCredits} credits remaining
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.email}
          </h2>
          <p className="text-gray-600">
            Ready to find your next qualified leads? You're on the {getUserTier()} tier.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {statsData.map((stat, index) => (
            <div key={index} className="bg-white rounded-lg shadow p-6 text-center">
              <div className={`bg-gradient-to-r ${stat.gradient} w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-white`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-1">{stat.value}</div>
              <div className="text-sm text-gray-600 mb-2">{stat.label}</div>
              <div className="text-xs text-blue-600 font-medium">{stat.description}</div>
            </div>
          ))}
        </div>

        {/* Current Tier Features */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h3 className="text-xl font-semibold mb-4">Your {getUserTier()} Tier Features</h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="space-y-2">
              {tierFeatures[getUserTier()]?.map((feature, index) => (
                <div key={index} className="flex items-center text-sm">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
                  {feature}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Quick Actions</h3>
          <div className="grid md:grid-cols-3 gap-6">
            {quickActions.map((action, index) => (
              <div key={index} onClick={action.onClick} className="cursor-pointer">
                <div className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-6 text-center">
                  <div className={`bg-gradient-to-r ${action.gradient} w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-white`}>
                    <action.icon className="w-8 h-8" />
                  </div>
                  <h4 className="text-xl font-semibold text-gray-900 mb-2">{action.title}</h4>
                  <p className="text-gray-600 mb-3">{action.description}</p>
                  <div className="text-sm font-bold text-blue-600">
                    {action.benefit}
                  </div>
                  {action.title === 'Export Your Data' && exportLoading && (
                    <div className="mt-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600 mx-auto"></div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Low Credits Warning */}
        {totalCredits <= 5 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
            <div className="flex items-center">
              <AlertCircle className="w-6 h-6 text-yellow-600 mr-3" />
              <div>
                <h3 className="text-lg font-semibold text-yellow-900">Running Low on Credits</h3>
                <p className="text-yellow-700">
                  You have {totalCredits} credits remaining. Consider purchasing more credits to continue finding leads.
                </p>
                <button
                  onClick={handleBuyCredits}
                  className="mt-3 bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700"
                >
                  Get More Credits
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Getting Started Guide */}
        {recentSearches.length === 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">Getting Started</h3>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-6 h-6 text-blue-600" />
                </div>
                <h4 className="font-semibold mb-2">1. Search for Leads</h4>
                <p className="text-sm text-gray-600">Use filters to find your ideal prospects</p>
              </div>
              <div className="text-center">
                <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Zap className="w-6 h-6 text-green-600" />
                </div>
                <h4 className="font-semibold mb-2">2. Get AI Enhancements</h4>
                <p className="text-sm text-gray-600">Receive personalized openers and insights</p>
              </div>
              <div className="text-center">
                <div className="bg-purple-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Download className="w-6 h-6 text-purple-600" />
                </div>
                <h4 className="font-semibold mb-2">3. Export & Connect</h4>
                <p className="text-sm text-gray-600">Download leads and start outreach</p>
              </div>
            </div>
            <div className="text-center mt-6">
              <button
                onClick={handleStartSearch}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 inline-flex items-center"
              >
                <Search className="w-5 h-5 mr-2" />
                Start Your First Search
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

