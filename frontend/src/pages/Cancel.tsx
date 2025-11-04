import React from 'react'
import { useNavigate } from 'react-router-dom'
import { XCircle, ArrowLeft, ArrowRight } from 'lucide-react'

export default function Cancel() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen gradient-bg flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="relative">
          {/* Background glow effect */}
          <div className="absolute -inset-4 bg-gradient-to-r from-red-600 to-pink-600 rounded-2xl blur-xl opacity-20"></div>
          
          <div className="relative bg-white/90 backdrop-blur-sm py-12 px-6 shadow-2xl sm:rounded-2xl sm:px-10 border border-gray-200/50 text-center">
            {/* Cancel Icon */}
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-red-500 to-pink-600 mb-6">
              <XCircle className="h-8 w-8 text-white" />
            </div>
            
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Payment Cancelled
            </h1>
            
            <p className="text-lg text-gray-600 mb-8">
              No worries! You can try again anytime. The Pro Pack is still available for $149.
            </p>
            
            <div className="space-y-4">
              <button
                onClick={() => navigate('/')}
                className="w-full btn-primary text-lg py-4 flex items-center justify-center"
              >
                <ArrowRight className="w-5 h-5 mr-2" />
                Try Again
              </button>
              
              <button
                onClick={() => navigate('/dashboard')}
                className="w-full btn-secondary text-lg py-4 flex items-center justify-center"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back to Dashboard
              </button>
            </div>
            
            <p className="text-sm text-gray-500 mt-6">
              Need help? Contact us at support@leadharvest.com
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
