import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

export default function Dashboard() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [exportLoading, setExportLoading] = useState(false)

  const handleExportSample = () => {
    const sampleData = `Name,Title,Company,Email
"Sample Lead","CEO","TechCorp","sample@techcorp.com"
"Demo Contact","VP Sales","InnovateCorp","demo@innovate.com"`
    
    const blob = new Blob([sampleData], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'sample_export.csv'
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Sample exported')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow p-6">
          <h1 className="text-3xl font-bold mb-6">LeadHarvest Dashboard</h1>
          <p className="mb-4">Welcome, {user?.email}</p>
          
          <div className="grid gap-4 md:grid-cols-3">
            <button 
              onClick={() => navigate('/dashboard')}
              className="p-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Search for Leads
            </button>
            
            <button 
              onClick={handleExportSample}
              className="p-4 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Export Sample Data
            </button>
            
            <button 
              onClick={logout}
              className="p-4 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Logout
            </button>
          </div>

          <div className="mt-6">
            <p>Credits: Basic={user?.basic_credits}, Pro={user?.pro_credits}, Enterprise={user?.enterprise_credits}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
