import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { stripeService } from '../services/stripe'
import { ArrowRight, Check, Star, Users, Zap, Shield, Search, Mail, Download, TrendingUp, Award, Clock, Target, DollarSign, Rocket, Globe, BarChart3 } from 'lucide-react'
import { Button, Card, IconBadge, FeatureItem, PricingCard, TestimonialCard } from '../components/UI'
import toast from 'react-hot-toast'

export default function LandingPage() {
  const [loading, setLoading] = useState(false)
  const [selectedTier, setSelectedTier] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchLoading, setSearchLoading] = useState(false)
  const { user } = useAuth()
  const navigate = useNavigate()

  const handleGetStarted = async (tier: string = 'pro') => {
    if (user) {
      navigate('/dashboard')
      return
    }

    setLoading(true)
    setSelectedTier(tier)
    try {
      const { session_url } = await stripeService.createCheckoutSession(
        tier,
        `${window.location.origin}/success`,
        `${window.location.origin}/cancel`
      )
      await stripeService.redirectToCheckout(session_url)
    } catch (error) {
      toast.error('Failed to start checkout. Please try again.')
      setLoading(false)
      setSelectedTier('')
    }
  }

  const handleStarterClick = () => handleGetStarted('starter')
  const handleProClick = () => handleGetStarted('pro')
  const handleEnterpriseClick = () => {
    toast('Please contact our sales team for Enterprise pricing.')
  }

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a search query')
      return
    }

    if (!user) {
      // If user is not logged in, redirect to register with the search query
      navigate('/register', { state: { searchQuery: searchQuery.trim() } })
      return
    }

    setSearchLoading(true)
    try {
      // Parse the search query to extract search parameters
      const searchParams = parseSearchQuery(searchQuery.trim())
      
	  const token = localStorage.getItem('token')
	  const response = await fetch(`http://3.239.227.104:8000/api/v1/leads/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          filters: {
          industry: searchParams.industry,
          role: searchParams.jobTitle,
          location: searchParams.location,
          company_size: searchParams.companySize,
          limit: 5
          }
        })
      })
      const data = await response.json()
      if (data.query_id) {
	    toast.success('Search completed! Redirecting to results...')
        navigate(`/results/${data.query_id}`)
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
        toast.error('Search failed. Please try again.')
      }
    } finally {
      setSearchLoading(false)
    }
  }

  const parseSearchQuery = (query: string) => {
    // Simple parsing logic for demo purposes
    // In a real implementation, you might want more sophisticated parsing
    const lowerQuery = query.toLowerCase()
    
    let industry = ''
    let jobTitle = ''
    let companySize = ''
    let location = ''
    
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
    
    // Extract job title
    if (lowerQuery.includes('director')) {
      jobTitle = 'Director'
    } else if (lowerQuery.includes('vp') || lowerQuery.includes('vice president')) {
      jobTitle = 'VP'
    } else if (lowerQuery.includes('ceo') || lowerQuery.includes('chief')) {
      jobTitle = 'CEO'
    } else if (lowerQuery.includes('manager')) {
      jobTitle = 'Manager'
    } else if (lowerQuery.includes('head')) {
      jobTitle = 'Head'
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
      query: query,
      industry,
      jobTitle,
      companySize,
      location
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  // Enhanced pricing data with stronger value propositions
  const pricingData = [
    {
      title: 'Starter',
      price: '$49',
      description: 'Perfect for freelancers and small teams',
      features: [
        '25 verified leads with 95%+ accuracy',
        'AI-generated personalized openers',
        'CSV export with full contact details',
        'Email verification included',
        'Basic analytics dashboard'
      ],
      excludedFeatures: ['CRM integration', 'Priority support'],
      buttonText: 'Get Started Now',
      onClick: handleStarterClick,
      popular: false,
      savings: 'Save 50% vs manual research'
    },
    {
      title: 'Pro Pack',
      price: '$149',
      description: 'Best value for growing businesses',
      features: [
        '100 verified leads with 95%+ accuracy',
        'AI-generated personalized openers',
        'CSV export with full contact details',
        'Email verification included',
        'HubSpot & Salesforce integration',
        'Priority support & onboarding',
        'Advanced analytics & reporting'
      ],
      buttonText: 'Get Pro Pack',
      onClick: handleProClick,
      popular: true,
      loading: loading && selectedTier === 'pro',
      savings: 'Save 70% vs traditional agencies',
      bonus: 'Free 30-day CRM setup'
    },
    {
      title: 'Enterprise',
      price: '$499',
      description: 'For large teams and agencies',
      features: [
        '500 verified leads with 95%+ accuracy',
        'AI-generated personalized openers',
        'CSV export with full contact details',
        'Email verification included',
        'All CRM integrations (HubSpot, Salesforce, Pipedrive)',
        'Dedicated account manager',
        'Custom AI training for your industry',
        'White-label reports & analytics',
        'API access for custom integrations'
      ],
      buttonText: 'Contact Sales',
      onClick: handleEnterpriseClick,
      popular: false,
      savings: 'Save 80% vs enterprise solutions',
      bonus: 'Free custom AI training'
    }
  ]

  // Enhanced features data with stronger benefits
  const featuresData = [
    {
      icon: Target,
      title: 'Laser-Targeted Leads',
      description: 'Find decision-makers with precision targeting. Get leads that actually convert, not just random contacts.',
      gradient: 'from-blue-500 to-indigo-600',
      benefit: '3x higher conversion rates'
    },
    {
      icon: Zap,
      title: 'AI-Powered Personalization',
      description: 'Each opener is uniquely crafted based on the lead\'s role, company, and industry context.',
      gradient: 'from-indigo-500 to-purple-600',
      benefit: '5x better response rates'
    },
    {
      icon: Shield,
      title: 'Verified & Validated',
      description: 'Every email is verified in real-time. No more bounces, no more wasted time on invalid contacts.',
      gradient: 'from-purple-500 to-pink-600',
      benefit: '95%+ deliverability rate'
    },
    {
      icon: Rocket,
      title: 'Instant Results',
      description: 'From search to outreach in minutes, not days. Get your leads ready for campaigns immediately.',
      gradient: 'from-pink-500 to-red-600',
      benefit: '10x faster than manual research'
    },
    {
      icon: DollarSign,
      title: 'Proven ROI',
      description: 'Our customers see an average 300% increase in response rates and 5x faster sales cycles.',
      gradient: 'from-red-500 to-orange-600',
      benefit: '300% ROI within 30 days'
    },
    {
      icon: Globe,
      title: 'Global Reach',
      description: 'Access leads from 50+ countries with localized data and compliance with international regulations.',
      gradient: 'from-orange-500 to-yellow-600',
      benefit: '50+ countries covered'
    }
  ]

  // Enhanced process steps with stronger messaging
  const processSteps = [
    {
      icon: Search,
      title: 'Define Your Target',
      description: 'Use our advanced filters to find your ideal prospects by role, company size, industry, and location.',
      gradient: 'from-blue-500 to-indigo-600',
      time: '30 seconds'
    },
    {
      icon: Shield,
      title: 'Verify & Enrich',
      description: 'Our system validates emails and enriches data with company information and social profiles.',
      gradient: 'from-indigo-500 to-purple-600',
      time: '2 minutes'
    },
    {
      icon: Zap,
      title: 'Generate Openers',
      description: 'AI creates personalized opening lines that reference specific company events, news, or challenges.',
      gradient: 'from-purple-500 to-pink-600',
      time: '1 minute'
    },
    {
      icon: Download,
      title: 'Export & Launch',
      description: 'Download your leads as CSV or push directly to your CRM. Ready for immediate outreach.',
      gradient: 'from-pink-500 to-red-600',
      time: '30 seconds'
    }
  ]

  // Enhanced testimonials with specific results
  const testimonialsData = [
    {
      quote: "LeadHarvest transformed our sales process. We went from 2% to 15% response rates in just 30 days. The AI openers are incredibly personalized and our pipeline grew by 400%.",
      author: "Sarah Johnson",
      role: "VP of Sales",
      company: "TechCorp",
      results: "400% pipeline growth"
    },
    {
      quote: "The email verification feature alone saved us 20 hours per week. No more bounces, no more wasted time. Our sales team can focus on what matters - closing deals.",
      author: "Mike Chen",
      role: "Sales Director",
      company: "GrowthCo",
      results: "20 hours saved weekly"
    },
    {
      quote: "Best investment we made this year. We generated $50K in new revenue within 60 days using LeadHarvest. The ROI is incredible and the leads are high-quality.",
      author: "Lisa Rodriguez",
      role: "CEO",
      company: "StartupXYZ",
      results: "$50K revenue in 60 days"
    }
  ]

  // Social proof data
  const socialProof = [
    { number: '10,000+', label: 'Leads Generated' },
    { number: '500+', label: 'Happy Customers' },
    { number: '95%', label: 'Email Accuracy' },
    { number: '300%', label: 'Avg. Response Rate' }
  ]

  return (
    <div className="min-h-screen gradient-bg">
      {/* Sticky Navigation */}
      <nav className="nav-glass sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gradient">LeadHarvest</h1>
            </div>
            <div className="flex items-center space-x-4">
              {user ? (
                <Button onClick={() => navigate('/dashboard')}>
                  Dashboard
                </Button>
              ) : (
                <>
                  <Button variant="outline" onClick={() => navigate('/login')}>
                    Login
                  </Button>
                  <Button onClick={() => navigate('/register')}>
                    Get Started
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 via-indigo-600/10 to-purple-600/10"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 relative">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <Card variant="glass" className="px-6 py-3 text-sm font-medium flex items-center">
                <Star className="w-4 h-4 mr-2 text-yellow-500" />
                <span className="text-gradient font-semibold">🔥 Limited Time: 50% Off Pro Pack</span>
              </Card>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
              Stop Wasting Time on 
              <br />
              <span className="text-gradient">Cold Outreach</span>
            </h1>
            
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
              Get verified, enriched leads with AI-generated openers that actually convert. 
              <strong> 10x faster than manual research, 5x better response rates.</strong>
            </p>
            
            {/* Social Proof */}
            <div className="flex flex-wrap justify-center gap-8 mb-8">
              {socialProof.map((proof, index) => (
                <div key={index} className="text-center">
                  <div className="text-2xl font-bold text-primary-600">{proof.number}</div>
                  <div className="text-sm text-gray-600">{proof.label}</div>
                </div>
              ))}
            </div>
            
            {/* Interactive Lead Search Interface */}
            <Card variant="glass" className="max-w-2xl mx-auto mb-12 p-8">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Try it: 'Marketing Directors at SaaS companies'"
                    className="input-field"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={handleKeyPress}
                  />
                </div>
                <Button 
                  icon={Search}
                  onClick={handleSearch}
                  loading={searchLoading}
                  disabled={searchLoading}
                >
                  {searchLoading ? 'Searching...' : 'Find Leads'}
                </Button>
              </div>
              <p className="text-sm text-gray-500 mt-3 text-center">
                {user ? 'Search for qualified leads instantly' : 'Get 5 free leads to test our accuracy'}
              </p>
            </Card>
            
            {/* Feature Highlights */}
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-8 mb-12">
              <div className="flex items-center text-gray-600 glass-card px-4 py-2">
                <Check className="w-5 h-5 text-green-500 mr-2" />
                95% email accuracy
              </div>
              <div className="flex items-center text-gray-600 glass-card px-4 py-2">
                <Check className="w-5 h-5 text-green-500 mr-2" />
                AI personalized openers
              </div>
              <div className="flex items-center text-gray-600 glass-card px-4 py-2">
                <Check className="w-5 h-5 text-green-500 mr-2" />
                Instant results
              </div>
            </div>
            
            <Button size="lg" icon={ArrowRight} onClick={() => handleGetStarted('pro')}>
              Start Finding Leads Now
            </Button>
            
            <p className="text-sm text-gray-500 mt-4">
              No credit card required • 30-day money-back guarantee
            </p>
          </div>
        </div>
      </div>

      {/* Process Flow Section */}
      <div className="py-20 bg-white/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              From Search to Outreach in 4 Minutes
            </h2>
            <p className="text-xl text-gray-600">
              What used to take hours now takes minutes
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {processSteps.map((step, index) => (
              <Card key={index} variant="default" className="text-center">
                <IconBadge 
                  icon={step.icon} 
                  gradient={step.gradient} 
                  className="mx-auto mb-4" 
                />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {index + 1}. {step.title}
                </h3>
                <p className="text-gray-600 mb-3">
                  {step.description}
                </p>
                <div className="text-sm font-medium text-primary-600">
                  {step.time}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Why LeadHarvest Beats Everything Else
            </h2>
            <p className="text-xl text-gray-600">
              Built by sales teams, for sales teams
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {featuresData.map((feature, index) => (
              <Card key={index} variant="feature" className="text-center">
                <IconBadge 
                  icon={feature.icon} 
                  gradient={feature.gradient} 
                  className="mx-auto mb-4" 
                />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600 mb-3">{feature.description}</p>
                <div className="text-sm font-bold text-primary-600">
                  {feature.benefit}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <div className="py-20 bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Choose Your Growth Plan
            </h2>
            <p className="text-xl text-gray-600">
              Start small, scale big. No contracts, cancel anytime.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {pricingData.map((plan, index) => (
              <div key={index} className="relative">
                <PricingCard
                  title={plan.title}
                  price={plan.price}
                  description={plan.description}
                  features={plan.features}
                  excludedFeatures={plan.excludedFeatures || []}
                  buttonText={plan.buttonText}
                  onClick={plan.onClick}
                  popular={plan.popular}
                  loading={plan.loading}
                />
                {plan.savings && (
                  <div className="absolute -top-2 -right-2 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                    {plan.savings}
                  </div>
                )}
                {plan.bonus && (
                  <div className="absolute -bottom-2 -left-2 bg-blue-500 text-white px-3 py-1 rounded-full text-sm font-semibold">
                    {plan.bonus}
                  </div>
                )}
              </div>
            ))}
          </div>
          
          <div className="text-center mt-12">
            <p className="text-gray-600 mb-4">
              All plans include:
            </p>
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-500">
              <span className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                No contracts
              </span>
              <span className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                Cancel anytime
              </span>
              <span className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                30-day money back
              </span>
              <span className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                Instant access
              </span>
              <span className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                Free onboarding
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Testimonials Section */}
      <div className="bg-white/50 backdrop-blur-sm py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Trusted by 500+ Sales Teams
            </h2>
            <p className="text-xl text-gray-600">
              See what our customers are saying
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {testimonialsData.map((testimonial, index) => (
              <Card key={index} variant="testimonial">
                <div className="flex items-center mb-4">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-gray-600 mb-4">"{testimonial.quote}"</p>
                <div className="font-semibold text-gray-900">{testimonial.author}</div>
                <div className="text-sm text-gray-500 mb-2">{testimonial.role}, {testimonial.company}</div>
                <div className="text-sm font-bold text-primary-600">{testimonial.results}</div>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="py-16 bg-white/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-lg text-gray-600">
              Everything you need to know about LeadHarvest
            </p>
          </div>
          
          <div className="space-y-6">
            <Card variant="feature">
              <div className="flex items-start">
                <IconBadge icon={Award} size="sm" className="mr-4 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    How accurate is the email verification?
                  </h3>
                  <p className="text-gray-600">
                    Our email verification achieves 95%+ accuracy using industry-leading technology. We verify emails in real-time to ensure maximum deliverability and reduce bounce rates.
                  </p>
                </div>
              </div>
            </Card>
            
            <Card variant="feature">
              <div className="flex items-start">
                <IconBadge icon={Download} size="sm" className="mr-4 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Can I export my leads to my CRM?
                  </h3>
                  <p className="text-gray-600">
                    Yes! You can export leads as CSV files or push them directly to HubSpot, Salesforce, and Pipedrive. We're adding more CRM integrations based on customer demand.
                  </p>
                </div>
              </div>
            </Card>
            
            <Card variant="feature">
              <div className="flex items-start">
                <IconBadge icon={Zap} size="sm" className="mr-4 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    How personalized are the AI openers?
                  </h3>
                  <p className="text-gray-600">
                    Our AI analyzes each lead's role, company, industry, recent news, and social activity to create highly personalized opening lines that reference specific context and pain points.
                  </p>
                </div>
              </div>
            </Card>
            
            <Card variant="feature">
              <div className="flex items-start">
                <IconBadge icon={Clock} size="sm" className="mr-4 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Is there a contract or subscription?
                  </h3>
                  <p className="text-gray-600">
                    No contracts! All plans are one-time payments. You get credits to use whenever you want, with no recurring fees. We also offer a 30-day money-back guarantee.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Enhanced Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-xl font-bold mb-4">LeadHarvest</h3>
              <p className="text-gray-400">
                AI-powered lead generation that actually converts.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Lead Search</li>
                <li>Email Verification</li>
                <li>AI Openers</li>
                <li>Export Tools</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Help Center</li>
                <li>Contact Us</li>
                <li>API Documentation</li>
                <li>Status</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-gray-400">
                <li>About</li>
                <li>Blog</li>
                <li>Careers</li>
                <li>Privacy</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 LeadHarvest. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
