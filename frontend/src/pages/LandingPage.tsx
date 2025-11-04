import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { stripeService } from '../services/stripe'
import { ArrowRight, Check, Star, Users, Zap, Shield, Search, Mail, Download, TrendingUp, Award, Clock, Target, DollarSign, Rocket, Globe, BarChart3, Brain, Database, Settings } from 'lucide-react'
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
      // For now, redirect to register since Stripe isn't fully integrated
      navigate('/register', { state: { selectedTier: tier } })
    } catch (error) {
      toast.error('Failed to start checkout. Please try again.')
      setLoading(false)
      setSelectedTier('')
    }
  }

  const handleBasicClick = () => handleGetStarted('basic')
  const handleProClick = () => handleGetStarted('pro')
  const handleEnterpriseClick = () => handleGetStarted('enterprise')

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a search query')
      return
    }

    if (!user) {
      navigate('/register', { state: { searchQuery: searchQuery.trim() } })
      return
    }

    setSearchLoading(true)
    try {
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
    const lowerQuery = query.toLowerCase()
    
    let industry = ''
    let jobTitle = ''
    let companySize = ''
    let location = ''
    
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
    
    if (lowerQuery.includes('startup') || lowerQuery.includes('small')) {
      companySize = '1-50'
    } else if (lowerQuery.includes('medium') || lowerQuery.includes('mid')) {
      companySize = '51-200'
    } else if (lowerQuery.includes('large') || lowerQuery.includes('enterprise')) {
      companySize = '201-1000'
    }
    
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

  // Enhanced credit-based pricing tiers
  const pricingData = [
    {
      title: 'Basic Credits',
      price: '$50',
      priceDetail: '25 credits • $2.00 per lead',
      description: 'Perfect for testing and small campaigns',
      features: [
        '25 verified leads with 95%+ accuracy',
        'Standard contact data (name, email, phone, title)',
        'Basic AI-generated email openers',
        'Email verification included',
        'CSV export functionality',
        'Basic company information'
      ],
      excludedFeatures: ['Advanced AI features', 'Lead scoring', 'Multi-step sequences'],
      buttonText: 'Get Basic Credits',
      onClick: handleBasicClick,
      popular: false,
      gradient: 'from-blue-500 to-indigo-600',
      icon: Database,
      savings: 'Perfect for testing our quality'
    },
    {
      title: 'Pro Credits',
      price: '$149',
      priceDetail: '100 credits • $1.49 per lead',
      description: 'Best value for growing sales teams',
      features: [
        '100 verified leads with 95%+ accuracy',
        'Enhanced contact data + social profiles',
        'Advanced AI-generated email sequences (3-5 emails)',
        'Company intelligence reports (funding, tech stack)',
        'AI lead scoring with quality reasoning',
        'LinkedIn profile analysis',
        'Advanced email verification',
        'Priority processing speed',
        'HubSpot & Salesforce integration ready'
      ],
      buttonText: 'Get Pro Credits',
      onClick: handleProClick,
      popular: true,
      loading: loading && selectedTier === 'pro',
      gradient: 'from-indigo-500 to-purple-600',
      icon: Brain,
      savings: 'Most popular - Best value per lead'
    },
    {
      title: 'Enterprise Credits',
      price: '$500',
      priceDetail: '500 credits • $1.00 per lead',
      description: 'Maximum value for large teams',
      features: [
        '500 verified leads with 95%+ accuracy',
        'Premium data enrichment + intent signals',
        'Custom AI training for your industry',
        'Multi-channel sequences (email + LinkedIn + phone)',
        'Advanced lead scoring + buying intent analysis',
        'Company competitive analysis',
        'Real-time data verification',
        'White-label reporting capabilities',
        'All CRM integrations + API access',
        'Dedicated account manager',
        'Custom data fields and workflows'
      ],
      buttonText: 'Get Enterprise Credits',
      onClick: handleEnterpriseClick,
      popular: false,
      gradient: 'from-purple-500 to-pink-600',
      icon: Settings,
      savings: 'Lowest cost per lead + premium features'
    }
  ]

  // Enhanced features highlighting different credit tiers
  const featuresData = [
    {
      icon: Target,
      title: 'Precision Lead Targeting',
      description: 'All tiers include verified contacts with 95%+ accuracy. Higher tiers add intent signals and buying behavior analysis.',
      gradient: 'from-blue-500 to-indigo-600',
      benefit: 'Starting from $2.00/lead'
    },
    {
      icon: Brain,
      title: 'AI-Powered Intelligence',
      description: 'Basic credits get simple openers. Pro+ credits get multi-step sequences, lead scoring, and company intelligence.',
      gradient: 'from-indigo-500 to-purple-600',
      benefit: 'Smarter with higher tiers'
    },
    {
      icon: Database,
      title: 'Data Enrichment Levels',
      description: 'More credits = richer data. Enterprise credits include social signals, tech stack, and competitive analysis.',
      gradient: 'from-purple-500 to-pink-600',
      benefit: 'Deeper insights per tier'
    },
    {
      icon: Rocket,
      title: 'Processing Speed',
      description: 'All searches are fast, but Pro+ credits get priority processing and advanced background research.',
      gradient: 'from-pink-500 to-red-600',
      benefit: 'Priority with premium credits'
    },
    {
      icon: Settings,
      title: 'Integration & Customization',
      description: 'Basic exports to CSV. Higher tiers add CRM integrations, API access, and custom workflows.',
      gradient: 'from-red-500 to-orange-600',
      benefit: 'More integrations per tier'
    },
    {
      icon: Globe,
      title: 'Global Coverage',
      description: 'All credit types access leads from 50+ countries with local compliance and data regulations.',
      gradient: 'from-orange-500 to-yellow-600',
      benefit: 'Worldwide reach included'
    }
  ]

  // Enhanced process steps showing credit usage
  const processSteps = [
    {
      icon: Search,
      title: 'Choose Your Credit Tier',
      description: 'Select Basic ($2/lead), Pro ($1.49/lead), or Enterprise ($1/lead) based on your data needs.',
      gradient: 'from-blue-500 to-indigo-600',
      time: '30 seconds'
    },
    {
      icon: Shield,
      title: 'Search & Filter',
      description: 'Use advanced filters to find your ideal prospects. Each search deducts credits based on results found.',
      gradient: 'from-indigo-500 to-purple-600',
      time: '1 minute'
    },
    {
      icon: Brain,
      title: 'AI Enhancement',
      description: 'Our AI enriches leads based on your credit tier - from simple openers to full intelligence reports.',
      gradient: 'from-purple-500 to-pink-600',
      time: '2 minutes'
    },
    {
      icon: Download,
      title: 'Export & Use',
      description: 'Download enriched leads or push to your CRM. Credits are only used for delivered, verified leads.',
      gradient: 'from-pink-500 to-red-600',
      time: '30 seconds'
    }
  ]

  // Updated testimonials emphasizing value per credit
  const testimonialsData = [
    {
      quote: "Started with Basic credits to test quality, then upgraded to Pro. The multi-step email sequences from Pro credits increased our response rate from 2% to 15%. ROI was immediate.",
      author: "Sarah Johnson",
      role: "VP of Sales",
      company: "TechCorp",
      results: "15% response rate with Pro credits"
    },
    {
      quote: "Enterprise credits are worth every penny. The custom AI training for our SaaS industry and competitive analysis helped us close 3 major deals this quarter.",
      author: "Mike Chen",
      role: "Sales Director", 
      company: "GrowthCo",
      results: "$300K pipeline from 50 Enterprise credits"
    },
    {
      quote: "Love the flexibility. Use Basic credits for quick prospecting, Pro credits for important campaigns. Only pay for what we need, when we need it.",
      author: "Lisa Rodriguez",
      role: "CEO",
      company: "StartupXYZ",
      results: "50% cost savings vs subscriptions"
    }
  ]

  // Updated social proof
  const socialProof = [
    { number: '50,000+', label: 'Credits Used' },
    { number: '2,000+', label: 'Happy Customers' },
    { number: '95%', label: 'Email Accuracy' },
    { number: '$1.00', label: 'Lowest Cost/Lead' }
  ]

  return (
    <div className="min-h-screen gradient-bg">
      {/* Navigation */}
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
                <span className="text-gradient font-semibold">Pay Per Lead - No Subscriptions</span>
              </Card>
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
              Credits That Work
              <br />
              <span className="text-gradient">As Hard As You Do</span>
            </h1>
            
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed">
              Buy credits once, use them forever. Get better data and AI features as you scale.
              <strong> From $1.00 to $2.00 per verified lead with AI insights.</strong>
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
            
            {/* Interactive Search */}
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
                  {searchLoading ? 'Searching...' : 'Test Quality'}
                </Button>
              </div>
              <p className="text-sm text-gray-500 mt-3 text-center">
                {user ? 'Search for qualified leads instantly' : 'See our data quality before buying credits'}
              </p>
            </Card>
            
            <Button size="lg" icon={ArrowRight} onClick={() => handleGetStarted('pro')}>
              Buy Credits & Start Finding Leads
            </Button>
            
            <p className="text-sm text-gray-500 mt-4">
              Credits never expire • 30-day money-back guarantee • No subscriptions
            </p>
          </div>
        </div>
      </div>

      {/* Process Section */}
      <div className="py-20 bg-white/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              How Credits Work
            </h2>
            <p className="text-xl text-gray-600">
              Buy once, use forever. Better credits = richer data.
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
              More Credits = Better Intelligence
            </h2>
            <p className="text-xl text-gray-600">
              Each tier unlocks more powerful AI and data features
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
              Choose Your Credit Package
            </h2>
            <p className="text-xl text-gray-600">
              Buy credits once, use them forever. No subscriptions, no expiration.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {pricingData.map((plan, index) => (
              <div key={index} className="relative">
                <Card variant={plan.popular ? "pricing" : "feature"} className="h-full">
                  {plan.popular && (
                    <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white px-6 py-2 rounded-full text-sm font-semibold">
                        Most Popular
                      </div>
                    </div>
                  )}
                  
                  <div className="text-center mb-6">
                    <IconBadge 
                      icon={plan.icon} 
                      gradient={plan.gradient} 
                      className="mx-auto mb-4" 
                    />
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.title}</h3>
                    <div className="mb-2">
                      <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{plan.priceDetail}</p>
                    <p className="text-gray-600">{plan.description}</p>
                  </div>
                  
                  <div className="space-y-3 mb-8">
                    {plan.features.map((feature, featureIndex) => (
                      <div key={featureIndex} className="flex items-start">
                        <Check className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-600 text-sm">{feature}</span>
                      </div>
                    ))}
                    {plan.excludedFeatures?.map((feature, featureIndex) => (
                      <div key={featureIndex} className="flex items-start opacity-40">
                        <div className="w-5 h-5 mr-3 mt-0.5 flex-shrink-0">
                          <div className="w-3 h-3 bg-gray-300 rounded-full mt-1 ml-1"></div>
                        </div>
                        <span className="text-gray-400 text-sm line-through">{feature}</span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-auto">
                    <Button
                      onClick={plan.onClick}
                      loading={plan.loading}
                      variant={plan.popular ? "primary" : "outline"}
                      className="w-full mb-4"
                    >
                      {plan.buttonText}
                    </Button>
                    <p className="text-xs text-center text-gray-500">{plan.savings}</p>
                  </div>
                </Card>
              </div>
            ))}
          </div>
          
          <div className="text-center mt-12">
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-500">
              <span className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                Credits never expire
              </span>
              <span className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                No subscriptions
              </span>
              <span className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                30-day guarantee
              </span>
              <span className="flex items-center">
                <Check className="w-4 h-4 text-green-500 mr-2" />
                Instant access
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Testimonials */}
      <div className="bg-white/50 backdrop-blur-sm py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Real Results From Each Credit Tier
            </h2>
            <p className="text-xl text-gray-600">
              See how different teams use different credit levels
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
              Credit System FAQ
            </h2>
            <p className="text-lg text-gray-600">
              Everything about how credits work
            </p>
          </div>
          
          <div className="space-y-6">
            <Card variant="feature">
              <div className="flex items-start">
                <IconBadge icon={DollarSign} size="sm" className="mr-4 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    How does credit pricing work?
                  </h3>
                  <p className="text-gray-600">
                    Credits are charged per verified lead delivered. Basic credits ($2/lead) include standard data and simple AI. Pro credits ($1.49/lead) add advanced AI and company intelligence. Enterprise credits ($1/lead) include custom training and premium features.
                  </p>
                </div>
              </div>
            </Card>
            
            <Card variant="feature">
              <div className="flex items-start">
                <IconBadge icon={Clock} size="sm" className="mr-4 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Do credits expire?
                  </h3>
                  <p className="text-gray-600">
                    No! Credits never expire. Buy them once and use them whenever you need leads. No monthly subscriptions or recurring charges.
                  </p>
                </div>
              </div>
            </Card>
            
            <Card variant="feature">
              <div className="flex items-start">
                <IconBadge icon={Brain} size="sm" className="mr-4 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Can I mix different credit types?
                  </h3>
                  <p className="text-gray-600">
                    Yes! You can have Basic, Pro, and Enterprise credits in your account simultaneously. Choose which type to use for each search based on your campaign needs.
                  </p>
                </div>
              </div>
            </Card>
            
            <Card variant="feature">
              <div className="flex items-start">
                <IconBadge icon={Shield} size="sm" className="mr-4 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    What if a search returns no results?
                  </h3>
                  <p className="text-gray-600">
                    You're only charged for verified leads delivered. If a search returns no qualified results, no credits are used. You only pay for value received.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-xl font-bold mb-4">LeadHarvest</h3>
              <p className="text-gray-400">
                Credit-based lead generation that scales with your success.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Credit Tiers</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Basic Credits ($2.00/lead)</li>
                <li>Pro Credits ($1.49/lead)</li>
                <li>Enterprise Credits ($1.00/lead)</li>
                <li>Custom Packages</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Features</h4>
              <ul className="space-y-2 text-gray-400">
                <li>AI Lead Intelligence</li>
                <li>Email Verification</li>
                <li>Company Analysis</li>
                <li>CRM Integration</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Help Center</li>
                <li>Credit Calculator</li>
                <li>API Documentation</li>
                <li>Contact Sales</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>© 2024 LeadHarvest. Credits never expire. No subscriptions required.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}