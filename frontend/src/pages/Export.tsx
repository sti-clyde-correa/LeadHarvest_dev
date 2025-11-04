import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ArrowLeft, Download, FileText, Users } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Export() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [leads, setLeads] = useState([])
  const [userTier, setUserTier] = useState('basic')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    // Get search results from localStorage
    const savedResults = localStorage.getItem('lastSearchResults')
    if (savedResults) {
      const parsedResults = JSON.parse(savedResults)
      setLeads(parsedResults)
    }

    // Determine user tier
    if (user?.enterprise_credits > 0) setUserTier('enterprise')
    else if (user?.pro_credits > 0) setUserTier('pro')
    else if (user?.basic_credits > 0) setUserTier('basic')
  }, [user])

  const getTierFields = (tier) => {
    const basic = ['Name', 'Title', 'Company', 'Email', 'Phone', 'Location', 'AI_Opener']
    
    const pro = [
      ...basic, 
      'Lead_Score', 'Email_Sequence_1', 'Email_Sequence_2', 'Email_Sequence_3',
      'Company_Analysis', 'Enhancement_Level'
    ]
    
    const enterprise = [
      ...pro,
      'Buying_Intent', 'Engagement_Level', 'Growth_Signals', 
      'Email_Channel', 'LinkedIn_Channel', 'Phone_Channel',
      'Company_Intelligence', 'AI_Model_Used'
    ]

    switch(tier) {
      case 'enterprise': return enterprise
      case 'pro': return pro
      default: return basic
    }
  }

  const extractLeadData = (lead, tier) => {
    const baseData = {
      'Name': `${lead.first_name || ''} ${lead.last_name || ''}`.trim(),
      'Title': lead.title || '',
      'Company': lead.company_name || '',
      'Email': lead.email || '',
      'Phone': lead.phone || '',
      'Location': lead.location || '',
      'AI_Opener': lead.ai_opener || ''
    }

    if (tier === 'basic') return baseData

    const proData = {
      ...baseData,
      'Lead_Score': lead.lead_score || '',
      'Email_Sequence_1': (lead.email_sequence && lead.email_sequence[0]) || '',
      'Email_Sequence_2': (lead.email_sequence && lead.email_sequence[1]) || '',
      'Email_Sequence_3': (lead.email_sequence && lead.email_sequence[2]) || '',
      'Company_Analysis': JSON.stringify(lead.company_intelligence || {}),
      'Enhancement_Level': lead.enhancement_level || ''
    }

    if (tier === 'pro') return proData

    // Enterprise data
    return {
      ...proData,
      'Buying_Intent': lead.intent_signals?.buying_intent || '',
      'Engagement_Level': lead.intent_signals?.engagement_level || '',
      'Growth_Signals': (lead.intent_signals?.growth_signals || []).join('; '),
      'Email_Channel': lead.multi_channel_sequence?.email || '',
      'LinkedIn_Channel': lead.multi_channel_sequence?.linkedin || '',
      'Phone_Channel': lead.multi_channel_sequence?.phone || '',
      'Company_Intelligence': JSON.stringify(lead.company_intelligence || {}),
      'AI_Model_Used': lead.ai_model_used || ''
    }
  }

  const handleExport = () => {
    setExporting(true)
    try {
      if (leads.length === 0) {
        toast.error('No leads to export. Please search for leads first.')
        return
      }

      const fields = getTierFields(userTier)
      const csvData = leads.map(lead => extractLeadData(lead, userTier))
      
      const csvContent = [
        fields.join(','),
        ...csvData.map(row => 
          fields.map(field => `"${String(row[field] || '').replace(/"/g, '""')}"`).join(',')
        )
      ].join('\n')

      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `leadharvest_${userTier}_${leads.length}_leads.csv`
      link.click()
      URL.revokeObjectURL(url)

      toast.success(`Exported ${leads.length} leads with ${fields.length} ${userTier} tier columns!`)
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Export failed')
    } finally {
      setExporting(false)
    }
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
              <h1 className="text-2xl font-bold text-gray-900">Export Data</h1>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-center mb-8">
            <FileText className="w-16 h-16 text-blue-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Export Your Leads</h2>
            <p className="text-gray-600">Export your search results with tier-specific enhanced data</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">Your Tier: {userTier.charAt(0).toUpperCase() + userTier.slice(1)}</h3>
              <p className="text-sm text-blue-800">Export includes {getTierFields(userTier).length} data columns</p>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="font-semibold text-green-900 mb-2">Available Leads</h3>
              <p className="text-sm text-green-800">{leads.length} leads ready for export</p>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">Export Columns ({userTier} tier):</h3>
            <div className="flex flex-wrap gap-2">
              {getTierFields(userTier).map(field => (
                <span key={field} className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm">
                  {field}
                </span>
              ))}
            </div>
          </div>

          {leads.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No leads available for export</p>
              <button
                onClick={() => navigate('/dashboard')}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Search for Leads
              </button>
            </div>
          ) : (
            <div className="text-center">
              <button
                onClick={handleExport}
                disabled={exporting}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center mx-auto"
              >
                {exporting ? (
                  <div className="loading-spinner mr-2"></div>
                ) : (
                  <Download className="w-5 h-5 mr-2" />
                )}
                Export {leads.length} Leads to CSV
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
