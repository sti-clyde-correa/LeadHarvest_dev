import { loadStripe } from '@stripe/stripe-js'
import { api } from './api'

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY || '')

export const stripeService = {
  async createCheckoutSession(tier: string, successUrl: string, cancelUrl: string) {
    const response = await api.post('/checkout/session', {
      tier: tier,
      success_url: successUrl,
      cancel_url: cancelUrl,
    })
    return response.data
  },

  async redirectToCheckout(sessionUrl: string) {
    const stripe = await stripePromise
    if (stripe) {
      window.location.href = sessionUrl
    }
  },
}

export default stripeService
