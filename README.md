# FoodIQ Restaurant Management System

A complete restaurant management solution built with modern web technologies.

## 🏗️ Architecture

**Frontend:** Vite + React + TypeScript + shadcn/ui + Tailwind CSS
**Backend:** Node.js + Express + TypeScript
**Database:** MySQL
**Authentication:** Firebase Authentication

## ✨ Features

- **Restaurant Profile Management** - Complete restaurant information management
- **Menu Management** - Add, edit, delete menu items with categories
- **Phone Authentication** - Secure SMS-based authentication with OTP
- **Real-time Dashboard** - Overview of restaurant statistics
- **Responsive Design** - Works on desktop and mobile devices
- **RESTful API** - Clean backend API with proper error handling
- **MySQL Database** - Relational database with proper schema design

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8.0+
- Firebase account

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd foodiq-testing
   ```

2. **Follow the complete setup guide**
   ```bash
   # See detailed instructions in SETUP_GUIDE.md
   cat SETUP_GUIDE.md
   ```

3. **Start the application**
   ```bash
   # Terminal 1: Backend
   cd server && npm run dev

   # Terminal 2: Frontend
   npm run dev
   ```

4. **Access the application**
   - Frontend: http://localhost:8080
   - Backend API: http://localhost:3004

## 👤 Registration & Setup

### For New Restaurant Owners

1. **Access the Login Page**
   - Navigate to `http://localhost:8080`
   - Click on the login link or access `/login`

2. **Phone Authentication**
   - Enter your phone number (e.g., +911234567890)
   - Click "Send Code" to receive an OTP
   - **Note:** Using mock OTP for development (Firebase billing required for real SMS)
   - Enter the OTP code: `123456` (demo OTP for development)
   - Click "Verify Code" to complete authentication

3. **Create Restaurant Profile**
   - After successful login, you'll be redirected to the restaurant profile page
   - Fill in your restaurant details:
     - Restaurant Name (required)
     - Address
     - Cuisine Type
     - Phone Number
     - Email Address
     - Operating Status (Open/Closed)
   - Click "Create Restaurant" to save

4. **Set Up Your Menu**
   - Navigate to the "Menu" section from the sidebar
   - Add your first menu items with prices and categories
   - Mark items as available/unavailable as needed

5. **Dashboard Overview**
   - View your restaurant statistics and recent activity
   - Monitor menu items, pricing, and availability

### Demo Credentials

- **Phone Number:** Any valid format (e.g., +911234567890)
- **OTP Code:** `123456` (works for any phone number in development mode)

## 📁 Project Structure

```
foodiq-testing/
├── server/                    # Backend API
│   ├── src/
│   │   ├── config/           # Database & Firebase config
│   │   ├── controllers/      # API controllers
│   │   ├── middlewares/      # Auth middleware
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── types/           # TypeScript interfaces
│   │   └── scripts/         # Migration & seed scripts
│   ├── package.json
│   └── README.md
├── src/                      # Frontend React app
│   ├── components/          # Reusable UI components
│   ├── pages/              # Page components
│   ├── services/           # API & auth services
│   ├── types/              # TypeScript types
│   └── config/             # Firebase config
├── public/                  # Static assets
├── package.json
├── vite.config.ts
├── tailwind.config.ts
└── SETUP_GUIDE.md           # Complete setup instructions
```

## 🔧 Tech Stack

### Frontend
- **Vite** - Fast build tool and dev server
- **React 18** - UI library with hooks
- **TypeScript** - Type-safe JavaScript
- **shadcn/ui** - Modern UI components
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Client-side routing
- **React Query** - Data fetching and caching
- **Firebase SDK** - Authentication (Mock Implementation)

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **TypeScript** - Type safety
- **MySQL2** - Database driver with connection pooling
- **Firebase Admin SDK** - Token verification (Mock Implementation)
- **Joi** - Input validation
- **Helmet** - Security headers
- **CORS** - Cross-origin resource sharing
- **Compression** - Response compression

### Database
- **MySQL 8.0+** - Relational database
- **Connection Pooling** - Efficient connection management
- **Foreign Keys** - Data integrity
- **Indexes** - Query performance

## 🔐 Security Features

- **Firebase Authentication** - Secure token-based auth (Mock Implementation)
- **Helmet Security Headers** - Protection against common attacks
- **CORS Configuration** - Controlled cross-origin access
- **Rate Limiting** - API abuse protection
- **Input Validation** - Sanitized and validated inputs
- **SQL Injection Protection** - Parameterized queries
- **Environment Variables** - Sensitive data protection

## 📊 Database Schema

### Core Tables
- **users** - Firebase authenticated users
- **restaurants** - Restaurant profiles (1:1 with users)
- **menu_items** - Menu items (1:many with restaurants)

### Relationships
```
users (1) ──── (1) restaurants
    │
    └─── (many) menu_items (via restaurants)
```

## 🚀 Deployment

### Backend Deployment
```bash
cd server
npm run build
npm start
```

### Frontend Deployment
```bash
npm run build
# Serve the dist/ folder with any static server
```

### Environment Setup
- Copy `.env.example` to `.env`
- Fill in your Firebase and database credentials
- Configure production URLs

## 🧪 Development

### Available Scripts

#### Frontend
```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

#### Backend
```bash
cd server
npm run dev          # Start dev server with hot reload
npm run build        # Build TypeScript
npm start           # Start production server
npm run migrate     # Run database migrations
npm run seed        # Seed database with sample data
npm run lint        # Run ESLint
```

### Code Quality
- **ESLint** - Code linting and formatting
- **TypeScript** - Type checking
- **Prettier** - Code formatting (recommended)

## 📚 Documentation

- **[Setup Guide](SETUP_GUIDE.md)** - Complete installation and configuration
- **[Backend API](server/README.md)** - Backend documentation
- **[Firebase Setup](#firebase-setup)** - Authentication configuration

## Firebase Setup

This project includes a ready-made Firebase web config and an initialization helper at `src/config/firebase.ts`.

Two common ways to include the Firebase SDK are shown below.

1) npm (recommended for this repo)

```bash
npm install firebase
```

Then import and initialize in `src/config/firebase.ts` (already present):

```ts
import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';

const firebaseConfig = {
   apiKey: "AIzaSyCGDeSIWlPleE7JHmLTSbXvBRk8m36fXyA",
   authDomain: "foodiq-42857.firebaseapp.com",
   databaseURL: "https://foodiq-42857-default-rtdb.firebaseio.com",
   projectId: "foodiq-42857",
   storageBucket: "foodiq-42857.firebasestorage.app",
   messagingSenderId: "1074779161696",
   appId: "1:1074779161696:web:cd7c4830217773c767ef05",
   measurementId: "G-5FC662T81W"
};

const app = initializeApp(firebaseConfig);
// Optional analytics in production
let analytics;
if (typeof window !== 'undefined' && import.meta.env.PROD) {
   try { analytics = getAnalytics(app); } catch (e) { console.warn(e); }
}

export { app, analytics };
export default app;
```

2) CDN (quick testing / playground)

Add this to your HTML for a quick test (not recommended for production bundling):

```html
<!-- Firebase App (required) -->
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"></script>
<!-- Add SDKs you need -->
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js"></script>
<script>
   const firebaseConfig = {
      apiKey: "AIzaSyCGDeSIWlPleE7JHmLTSbXvBRk8m36fXyA",
      authDomain: "foodiq-42857.firebaseapp.com",
      projectId: "foodiq-42857",
      appId: "1:1074779161696:web:cd7c4830217773c767ef05",
      measurementId: "G-5FC662T81W"
   };
   firebase.initializeApp(firebaseConfig);
</script>
```

Notes & tips
+- The project currently uses mock authentication for development (Firebase Phone Auth requires billing to be enabled)
+- To use real Firebase Phone Authentication: Enable billing in Firebase Console and add test phone numbers
+- For production deployment, enable billing and configure real service account credentials
+- The public keys/config in the web SDK are safe to include in client code — keep private keys and service account JSON on the server only.


## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
1. Check the [Setup Guide](SETUP_GUIDE.md)
2. Review error logs
3. Check Firebase Console for auth issues
4. Verify database connectivity

---

Built with ❤️ using modern web technologies.
