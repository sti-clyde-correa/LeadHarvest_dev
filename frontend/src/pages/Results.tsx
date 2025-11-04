import React, { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ArrowLeft, Download, Users, Zap, MapPin, Building } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Results() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [leads, setLeads] = useState([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  
  useEffect(() => {
    // Get leads from localStorage (passed from search page)
    const savedLeads = localStorage.getItem('searchResults')
    if (savedLeads) {
      setLeads(JSON.parse(savedLeads))
    }
    setLoading(false)
  }, [])

  const getTierSpecificFields = (lead, userTier) => {
    const baseFields = {
      name: `${lead.first_name || ''} ${lead.last_name || ''}`.trim(),
      title: lead.title || '',
      company: lead.company_name || '',
      email: lead.email || '',
      phone: lead.phone || '',
      location: lead.location || '',
      ai_opener: lead.ai_opener || ''
    }

    if (userTier === 'basic') {
      return baseFields
    } else if (userTier === 'pro') {
      return {
        ...baseFields,
        lead_score: lead.lead_score || '',
        email_sequence_1: (lead.email_sequence && lead.email_sequence[0]) || '',
        email_sequence_2: (lead.email_sequence && lead.email_sequence[1]) || '',
        email_sequence_3: (lead.email_sequence && lead.email_sequence[2]) || '',
        company_analysis: JSON.stringify(lead.company_intelligence || {}),
        enhancement_level: lead.enhancement_level || ''
      }
    } else if (userTier === 'enterprise') {
      return {
        ...baseFields,
        lead_score: lead.advanced_lead_score?.score || lead.lead_score || '',
        email_channel: lead.multi_channel_sequence?.email || '',
        linkedin_channel: lead.multi_channel_sequence?.linkedin || '',
        phone_channel: lead.multi_channel_sequence?.phone || '',
        company_intelligence: JSON.stringify(lead.company_intelligence || {}),
        buying_intent: lead.intent_signals?.buying_intent || '',
        engagement_level: lead.intent_signals?.engagement_level || '',
        growth_signals: (lead.intent_signals?.growth_signals || []).join('; '),
        enhancement_level: lead.enhancement_level || '',
        ai_model_used: lead.ai_model_used || ''
      }
    }
    return baseFields
  }

  const handleExportCSV = () => {
    setExporting(true)
    try {
      if (leads.length === 0) {
        toast.error('No leads to export')
        return
      }

      // Determine user tier
      let userTier = 'basic'
      if (user?.enterprise_credits > 0) userTier = 'enterprise'
      else if (user?.pro_credits > 0) userTier = 'pro'
      else if (user?.basic_credits > 0) userTier = 'basic'

      // Get tier-specific data
      const tierData = leads.map(lead => getTierSpecificFields(lead, userTier))
      
      if (tierData.length === 0) {
        toast.error('No data to export')
        return
      }

      // Create headers from first row keys
      const headers = Object.keys(tierData[0])
      
      // Create CSV content
      const csvContent = [
        headers.join(','),
        ...tierData.map(row => 
          headers.map(header => `"${String(row[header] || '').replace(/"/g, '""')}"`).join(',')
        )
      ].join('\n')

      // Download file
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `leadharvest_${userTier}_${leads.length}_leads.csv`
      link.click()
      URL.revokeObjectURL(url)

      toast.success(`Exported ${leads.length} leads with ${headers.length} ${userTier} tier fields!`)
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export CSV')
    } finally {
      setExporting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading results...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center text-gray-600 hover:text-gray-900 mr-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Search
              </button>
              <h1 className="text-2xl font-bold text-gray-900">Search Results</h1>
            </div>
            <div className="flex items-center space-x-4">
              {leads.length > 0 && (
                <button
                  onClick={handleExportCSV}
                  disabled={exporting}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center"
                >
                  {exporting ? (
                    <div className="loading-spinner mr-2"></div>
                  ) : (
                    <Download className="w-4 h-4 mr-2" />
                  )}
                  Export CSV
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b">
            <h2 className="text-xl font-semibold">Found {leads.length} leads</h2>
          </div>
          
          {leads.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No leads found. Try a new search.</p>
              <button
                onClick={() => navigate('/dashboard')}
                className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg"
              >
                Back to Search
              </button>
            </div>
          ) : (
            <div className="divide-y">
              {leads.map((lead, index) => (
                <div key={index} className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {lead.first_name} {lead.last_name}
                      </h3>
                      <p className="text-blue-600 font-medium">{lead.title}</p>
                      <p className="text-gray-600">{lead.company_name}</p>
                      <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-500">
                        <span>{lead.email}</span>
                        {lead.phone && <span>{lead.phone}</span>}
                        <span>{lead.location}</span>
                      </div>
                      
                      {/* Tier-specific data display */}
                      {lead.ai_opener && (
                        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                          <p className="text-sm font-medium text-blue-900">AI Opener:</p>
                          <p className="text-sm text-blue-800">{lead.ai_opener}</p>
                        </div>
                      )}
                      
                      {/* Pro/Enterprise additional data */}
                      {(user?.pro_credits > 0 || user?.enterprise_credits > 0) && lead.lead_score && (
                        <div className="mt-2 text-sm">
                          <span className="font-medium">Lead Score:</span> {lead.lead_score}
                        </div>
                      )}
                      
                      {user?.enterprise_credits > 0 && lead.intent_signals && (
                        <div className="mt-2 text-sm">
                          <span className="font-medium">Buying Intent:</span> {lead.intent_signals.buying_intent}
                          <span className="ml-4 font-medium">Engagement:</span> {lead.intent_signals.engagement_level}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
