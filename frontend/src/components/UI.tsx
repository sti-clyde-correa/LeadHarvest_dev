import React from 'react'
import { LucideIcon } from 'lucide-react'

// Reusable Button Component
interface ButtonProps {
  children: React.ReactNode
  onClick?: () => void
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  className?: string
  loading?: boolean
  icon?: LucideIcon
}

export const Button: React.FC<ButtonProps> = ({
  children,
  onClick,
  disabled = false,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  icon: Icon
}) => {
  const baseClasses = 'font-medium transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2'
  
  const variantClasses = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    outline: 'bg-transparent border-2 border-primary-600 text-primary-600 hover:bg-primary-600 hover:text-white'
  }
  
  const sizeClasses = {
    sm: 'py-2 px-4 text-sm',
    md: 'py-3 px-6',
    lg: 'py-4 px-8 text-lg'
  }
  
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {loading ? (
        <div className="loading-spinner mx-auto"></div>
      ) : (
        <div className="flex items-center justify-center">
          {Icon && <Icon className="w-5 h-5 mr-2" />}
          {children}
        </div>
      )}
    </button>
  )
}

// Reusable Card Component
interface CardProps {
  children: React.ReactNode
  variant?: 'default' | 'glass' | 'feature' | 'pricing' | 'testimonial'
  className?: string
  hover?: boolean
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  className = '',
  hover = true
}) => {
  const baseClasses = 'transition-all duration-300'
  
  const variantClasses = {
    default: 'card',
    glass: 'glass-card',
    feature: 'feature-card',
    pricing: 'pricing-card',
    testimonial: 'testimonial-card'
  }
  
  const hoverClasses = hover ? 'hover:scale-105' : ''
  
  return (
    <div className={`${baseClasses} ${variantClasses[variant]} ${hoverClasses} ${className}`}>
      {children}
    </div>
  )
}

// Reusable Icon Badge Component
interface IconBadgeProps {
  icon: LucideIcon
  gradient?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export const IconBadge: React.FC<IconBadgeProps> = ({
  icon: Icon,
  gradient = 'from-primary-600 to-indigo-600',
  size = 'md',
  className = ''
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16'
  }
  
  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  }
  
  return (
    <div className={`bg-gradient-to-br ${gradient} ${sizeClasses[size]} rounded-full flex items-center justify-center text-white ${className}`}>
      <Icon className={iconSizes[size]} />
    </div>
  )
}

// Reusable Feature Item Component
interface FeatureItemProps {
  icon: LucideIcon
  title: string
  description: string
  gradient?: string
  className?: string
}

export const FeatureItem: React.FC<FeatureItemProps> = ({
  icon: Icon,
  title,
  description,
  gradient = 'from-primary-600 to-indigo-600',
  className = ''
}) => {
  return (
    <Card variant="feature" className={`text-center ${className}`}>
      <IconBadge icon={Icon} gradient={gradient} className="mx-auto mb-4" />
      <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </Card>
  )
}

// Reusable Pricing Card Component
interface PricingCardProps {
  title: string
  price: string
  description: string
  features: string[]
  buttonText: string
  onClick: () => void
  popular?: boolean
  disabled?: boolean
  loading?: boolean
  excludedFeatures?: string[]
}

export const PricingCard: React.FC<PricingCardProps> = ({
  title,
  price,
  description,
  features,
  buttonText,
  onClick,
  popular = false,
  disabled = false,
  loading = false,
  excludedFeatures = []
}) => {
  return (
    <Card 
      variant="pricing" 
      className={`relative ${popular ? 'transform scale-105 border-2 border-primary-500' : ''}`}
    >
      {popular && (
        <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
          <span className="bg-gradient-to-r from-primary-600 to-indigo-600 text-white px-4 py-1 rounded-full text-sm font-semibold">
            Most Popular
          </span>
        </div>
      )}
      
      <div className="text-center">
        <h3 className="text-2xl font-bold text-gray-900 mb-2">{title}</h3>
        <div className="text-4xl font-bold text-primary-600 mb-4">
          {price}
          <span className="text-lg font-normal text-gray-500">/one-time</span>
        </div>
        <p className="text-gray-600 mb-6">{description}</p>
        
        <ul className="space-y-3 mb-8 text-left">
          {features.map((feature, index) => (
            <li key={index} className="flex items-center">
              <Check className="w-5 h-5 text-green-500 mr-3" />
              <span>{feature}</span>
            </li>
          ))}
          {excludedFeatures.map((feature, index) => (
            <li key={`excluded-${index}`} className="flex items-center text-gray-400">
              <Check className="w-5 h-5 text-gray-300 mr-3" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
        
        <Button
          onClick={onClick}
          disabled={disabled}
          loading={loading}
          className="w-full"
          size="lg"
        >
          {buttonText}
        </Button>
      </div>
    </Card>
  )
}

// Reusable Testimonial Card Component
interface TestimonialCardProps {
  quote: string
  author: string
  role: string
  company: string
  rating?: number
}

export const TestimonialCard: React.FC<TestimonialCardProps> = ({
  quote,
  author,
  role,
  company,
  rating = 5
}) => {
  return (
    <Card variant="testimonial">
      <div className="flex items-center mb-4">
        <div className="flex text-yellow-400">
          {[...Array(rating)].map((_, i) => (
            <Star key={i} className="w-4 h-4 fill-current" />
          ))}
        </div>
      </div>
      <p className="text-gray-600 mb-4">"{quote}"</p>
      <div className="font-semibold text-gray-900">{author}</div>
      <div className="text-sm text-gray-500">{role}, {company}</div>
    </Card>
  )
}

// Reusable Stats Card Component
interface StatsCardProps {
  icon: LucideIcon
  value: string | number
  label: string
  gradient?: string
  className?: string
}

export const StatsCard: React.FC<StatsCardProps> = ({
  icon: Icon,
  value,
  label,
  gradient = 'from-blue-500 to-indigo-600',
  className = ''
}) => {
  return (
    <Card variant="glass" className={`text-center ${className}`}>
      <IconBadge icon={Icon} gradient={gradient} className="mx-auto mb-4" />
      <div className="text-3xl font-bold text-gray-900 mb-1">{value}</div>
      <div className="text-sm text-gray-600">{label}</div>
    </Card>
  )
}

// Import necessary icons
import { Check, Star } from 'lucide-react'
