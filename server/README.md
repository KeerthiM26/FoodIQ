# FoodIQ Backend API

A Node.js + Express + TypeScript backend for the FoodIQ Restaurant Management System.

## Features

- **Authentication**: Firebase Authentication integration
- **Database**: MySQL with connection pooling
- **API**: RESTful API with proper error handling
- **Security**: Helmet, CORS, rate limiting
- **Validation**: Input validation and sanitization
- **TypeScript**: Full TypeScript support

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: MySQL
- **Authentication**: Firebase Admin SDK
- **Security**: Helmet, CORS, Express Rate Limit
- **Validation**: Joi

## Project Structure

```
server/
├── src/
│   ├── config/
│   │   ├── database.ts      # MySQL connection configuration
│   │   └── firebase.ts      # Firebase Admin SDK setup
│   ├── controllers/
│   │   ├── authController.ts
│   │   ├── restaurantController.ts
│   │   └── menuItemController.ts
│   ├── middlewares/
│   │   └── auth.ts          # Firebase token verification
│   ├── routes/
│   │   ├── auth.ts
│   │   ├── restaurants.ts
│   │   └── menuItems.ts
│   ├── services/
│   │   ├── userService.ts
│   │   ├── restaurantService.ts
│   │   └── menuItemService.ts
│   ├── types/
│   │   └── index.ts         # TypeScript interfaces
│   ├── scripts/
│   │   ├── migrate.ts       # Database migration script
│   │   └── seed.ts          # Database seeding script
│   ├── app.ts               # Express app configuration
│   └── server.ts            # Server entry point
├── package.json
├── tsconfig.json
└── .env.example
```

## Prerequisites

- Node.js 18+
- MySQL 8.0+
- Firebase project with Authentication enabled

## Installation

1. **Clone and navigate to server directory:**
   ```bash
   cd server
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment Setup:**
   ```bash
   cp .env.example .env
   ```

   Fill in your environment variables in `.env`:
   ```env
   PORT=3001
   NODE_ENV=development

   # Database
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=foodiq_db
   DB_USER=your_mysql_user
   DB_PASSWORD=your_mysql_password

   # Firebase
   FIREBASE_PROJECT_ID=your-project-id
   FIREBASE_PRIVATE_KEY_ID=your-private-key-id
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nyour-private-key\n-----END PRIVATE KEY-----\n"
   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
   FIREBASE_CLIENT_ID=your-client-id
   FIREBASE_AUTH_URI=https://accounts.google.com/o/oauth2/auth
   FIREBASE_TOKEN_URI=https://oauth2.googleapis.com/token
   FIREBASE_AUTH_PROVIDER_CERT_URL=https://www.googleapis.com/oauth2/v1/certs

   # CORS
   FRONTEND_URL=http://localhost:8080
   ```

4. **Database Setup:**

   Create MySQL database:
   ```sql
   CREATE DATABASE foodiq_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

   Run migrations:
   ```bash
   npm run migrate
   ```

   Optional: Seed with sample data:
   ```bash
   npm run seed
   ```

## Firebase Setup

1. **Create Firebase Project:**
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project or use existing one

2. **Enable Authentication:**
   - Go to Authentication > Sign-in method
   - Enable Email/Password provider

3. **Generate Service Account Key:**
   - Go to Project Settings > Service accounts
   - Generate new private key
   - Download the JSON file

4. **Configure Environment Variables:**
   - Copy values from the downloaded JSON to your `.env` file

## Running the Server

### Development
```bash
npm run dev
```

### Production
```bash
npm run build
npm start
```

The server will start on `http://localhost:3001`

## API Endpoints

### Authentication
- `POST /api/auth/ensure-user` - Ensure user exists in database
- `GET /api/auth/profile` - Get user profile

### Restaurants
- `GET /api/restaurants` - Get user's restaurant
- `POST /api/restaurants` - Create restaurant
- `PUT /api/restaurants` - Update restaurant

### Menu Items
- `GET /api/menu-items` - Get all menu items
- `POST /api/menu-items` - Create menu item
- `PUT /api/menu-items/:id` - Update menu item
- `DELETE /api/menu-items/:id` - Delete menu item
- `PATCH /api/menu-items/:id/toggle` - Toggle availability

### Health Check
- `GET /health` - Server health status

## Authentication

All API endpoints (except health check) require Firebase authentication:

1. Frontend gets Firebase ID token after login
2. Send token in Authorization header: `Bearer <firebase-id-token>`
3. Backend verifies token and extracts user information
4. User data is linked to MySQL database

## Database Schema

### Users Table
```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  firebase_uid VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### Restaurants Table
```sql
CREATE TABLE restaurants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  address TEXT,
  cuisine_type VARCHAR(100),
  phone VARCHAR(20),
  email VARCHAR(255),
  is_open BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### Menu Items Table
```sql
CREATE TABLE menu_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  category VARCHAR(100) NOT NULL,
  available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);
```

## Security Features

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing configuration
- **Rate Limiting**: API rate limiting
- **Input Validation**: Request validation with Joi
- **Firebase Token Verification**: Secure authentication
- **SQL Injection Protection**: Parameterized queries

## Development

### Scripts
- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run migrate` - Run database migrations
- `npm run seed` - Seed database with sample data

### Code Quality
- ESLint for code linting
- TypeScript for type safety
- Prettier for code formatting (recommended)

## Deployment

1. **Build the application:**
   ```bash
   npm run build
   ```

2. **Set environment variables for production**

3. **Start the server:**
   ```bash
   npm start
   ```

### Docker Deployment (Optional)

Create `Dockerfile`:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 3001
CMD ["npm", "start"]
```

## Troubleshooting

### Database Connection Issues
- Ensure MySQL is running
- Check database credentials in `.env`
- Verify database exists

### Firebase Authentication Issues
- Check Firebase project configuration
- Verify service account key is correct
- Ensure Authentication is enabled in Firebase Console

### CORS Issues
- Check `FRONTEND_URL` in `.env`
- Ensure frontend is running on the specified URL

## Contributing

1. Follow TypeScript and ESLint rules
2. Write tests for new features
3. Update documentation
4. Use conventional commits

## License

MIT License