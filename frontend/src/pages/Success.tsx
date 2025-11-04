import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle, ArrowRight, Zap } from 'lucide-react'

export default function Success() {
  const navigate = useNavigate()

  useEffect(() => {
    // Redirect to dashboard after 5 seconds
    const timer = setTimeout(() => {
      navigate('/dashboard')
    }, 5000)

    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div className="min-h-screen gradient-bg flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="relative">
          {/* Background glow effect */}
          <div className="absolute -inset-4 bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl blur-xl opacity-20"></div>
          
          <div className="relative bg-white/90 backdrop-blur-sm py-12 px-6 shadow-2xl sm:rounded-2xl sm:px-10 border border-gray-200/50 text-center">
            {/* Success Icon */}
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 mb-6">
              <CheckCircle className="h-8 w-8 text-white" />
            </div>
            
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Payment Successful!
            </h1>
            
            <p className="text-lg text-gray-600 mb-8">
              Your Pro Pack has been activated. You now have <span className="font-semibold text-primary-600">100 credits</span> to start finding leads.
            </p>
            
            {/* Features List */}
            <div className="space-y-3 mb-8 text-left">
              <div className="flex items-center">
                <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                <span>100 verified leads with email verification</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                <span>AI-generated personalized openers</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                <span>CSV export and CRM integration</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                <span>No contracts, cancel anytime</span>
              </div>
            </div>
            
            <button
              onClick={() => navigate('/dashboard')}
              className="w-full btn-primary text-lg py-4 flex items-center justify-center"
            >
              <Zap className="w-5 h-5 mr-2" />
              Start Finding Leads
              <ArrowRight className="w-5 h-5 ml-2" />
            </button>
            
            <p className="text-sm text-gray-500 mt-6">
              You'll be redirected to your dashboard in a few seconds...
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
