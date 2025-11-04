# LeadHarvest Pro Pack MVP

A production-ready MVP for LeadHarvest - an AI-powered lead generation platform that provides verified, enriched leads with personalized AI openers.

## 🚀 Features

### Core Functionality
- **Lead Generation**: Find and verify qualified B2B leads
- **Email Verification**: Built-in email validation to reduce bounce rates
- **AI-Powered Openers**: Personalized opening lines for each lead
- **Easy Export**: CSV export or direct CRM integration
- **No Contracts**: One-time payment, cancel anytime

### Technical Stack
- **Frontend**: React + TypeScript + Vite + Tailwind CSS
- **Backend**: FastAPI + SQLAlchemy + PostgreSQL/SQLite
- **Authentication**: JWT tokens with secure password hashing
- **Payment**: Stripe integration for secure checkout
- **AI**: OpenAI integration for personalized openers
- **Email Verification**: NeverBounce API integration

## 🎨 Enhanced Design

### Modern UI/UX Features
- **Gradient Backgrounds**: Beautiful blue-to-indigo gradients
- **Glassmorphism Effects**: Backdrop blur and transparency
- **Smooth Animations**: Hover effects, transitions, and micro-interactions
- **Responsive Design**: Optimized for all screen sizes
- **Professional Typography**: Clean, modern font hierarchy
- **Interactive Elements**: Hover states, focus rings, and visual feedback

### Visual Enhancements
- **Sticky Navigation**: Backdrop blur with gradient effects
- **Card-based Layout**: Modern card designs with shadows and borders
- **Icon Integration**: Lucide React icons throughout the interface
- **Color-coded Status**: Green verification badges, colored process steps
- **Loading States**: Smooth loading animations and spinners

## 🛠️ Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.11+
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd LH
   ```

2. **Start the Backend**
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   python3 -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
   ```

3. **Start the Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **Access the Application**
   - **Frontend**: http://localhost:3000
   - **Backend API**: http://127.0.0.1:8000
   - **API Documentation**: http://127.0.0.1:8000/docs

## 🎯 Demo Account

### Demo Credentials
- **Email**: `demo@leadharvest.com`
- **Password**: `demo123`
- **Credits**: 100 (pre-loaded)

### How to Use Demo
1. Visit http://localhost:3000
2. Click "Login" in the navigation
3. Use the "Use Demo Credentials" button or manually enter the credentials
4. Explore the dashboard and features

## 📱 Application Structure

### Frontend Pages
- **Landing Page**: Compelling hero section with lead search interface
- **Login/Register**: Secure authentication with demo account
- **Dashboard**: User dashboard with credits and lead management
- **Lead Search**: Interactive search interface with filters
- **Results**: Lead results with AI-generated openers
- **Checkout**: Stripe-powered payment flow

### Backend API Endpoints
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User authentication
- `GET /api/v1/auth/me` - Get current user info
- `POST /api/v1/leads/search` - Search for leads
- `POST /api/v1/checkout/create-session` - Create Stripe checkout
- `GET /api/v1/credits/balance` - Get user credits

## 🎨 Design Highlights

### Landing Page Features
- **Hero Section**: "Stop Overpaying for Stale Data" with interactive lead search
- **Pro Pack Section**: Feature highlights with process flow visualization
- **Pricing Table**: Transparent pricing with cost per lead breakdown
- **Testimonials**: Customer success stories with ratings
- **FAQ Section**: Common questions with visual indicators

### Interactive Elements
- **Lead Search Interface**: Real-time search with filters and results
- **Process Flow**: Visual step-by-step workflow with hover effects
- **Feature Cards**: Hoverable feature cards with icons and descriptions
- **Call-to-Action Buttons**: Gradient buttons with hover animations

## 🔧 Development

### Environment Variables
Create a `.env` file in the backend directory:
```env
DATABASE_URL=sqlite:///./leadharvest.db
SECRET_KEY=your-super-secret-key-change-in-production
STRIPE_SECRET_KEY=your-stripe-secret-key
OPENAI_API_KEY=your-openai-api-key
```

### Database
The application uses SQLite for development. The database file will be created automatically when you first run the application.

### API Testing
Use the interactive API documentation at http://127.0.0.1:8000/docs to test all endpoints.

## 🚀 Deployment

### Docker Support
The application includes Docker configurations for easy deployment:
- `docker-compose.yml` - Development setup
- `docker-compose.prod.yml` - Production setup
- `Dockerfile` - Frontend container
- `backend/Dockerfile` - Backend container

### Production Considerations
- Use PostgreSQL instead of SQLite
- Set up Redis for caching
- Configure proper CORS settings
- Use environment variables for secrets
- Set up SSL/TLS certificates

## 📊 Performance

### Frontend Optimizations
- **Vite Build**: Fast development and optimized production builds
- **Tailwind CSS**: Utility-first CSS for minimal bundle size
- **React Optimization**: Efficient component rendering
- **Lazy Loading**: Code splitting for better performance

### Backend Optimizations
- **FastAPI**: High-performance async framework
- **SQLAlchemy**: Efficient database operations
- **JWT Caching**: Optimized token validation
- **Connection Pooling**: Database connection management

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support, email support@leadharvest.com or create an issue in the repository.

---

**LeadHarvest Pro Pack MVP** - AI-powered lead generation that actually converts.


