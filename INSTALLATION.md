# Installation Guide - Hotel Reservation System 2025

## Prerequisites

### System Requirements
- Node.js 18+ 
- npm 8+
- MySQL 8.0+ (untuk production)
- Redis (opsional, untuk caching)
- Git

### Development Tools
- VS Code (recommended)
- Postman (untuk testing API)
- Android Studio (untuk mobile development)
- Expo CLI (untuk mobile development)

## Quick Start dengan Docker

### 1. Clone Repository
```bash
git clone <repository-url>
cd hotel-reservation-system
```

### 2. Setup Environment
```bash
# Copy environment files
cp backend/env.example backend/.env
cp web/.env.example web/.env

# Edit konfigurasi sesuai kebutuhan
nano backend/.env
nano web/.env
```

### 3. Run dengan Docker Compose
```bash
# Build dan start semua services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

### 4. Access Applications
- **Web App**: http://localhost:3000
- **API**: http://localhost:5000
- **phpMyAdmin**: http://localhost:8080
- **API Docs**: http://localhost:5000/api-docs

## Manual Installation

### Backend Setup

#### 1. Install Dependencies
```bash
cd backend
npm install
```

#### 2. Database Setup

**Option A: SQLite (Development)**
```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Seed database (optional)
npm run seed
```

**Option B: MySQL (Production)**
```bash
# Create database
mysql -u root -p
CREATE DATABASE hotel_reservation;

# Update .env file
DATABASE_URL="mysql://username:password@localhost:3306/hotel_reservation"

# Run migrations
npx prisma migrate deploy
```

#### 3. Start Backend
```bash
# Development
npm run dev

# Production
npm start
```

### Web Frontend Setup

#### 1. Install Dependencies
```bash
cd web
npm install
```

#### 2. Environment Configuration
```bash
# Create .env file
REACT_APP_API_URL=http://localhost:5000/api
```

#### 3. Start Web App
```bash
# Development
npm start

# Production build
npm run build
```

### Mobile App Setup

#### 1. Install Dependencies
```bash
cd mobile
npm install
```

#### 2. Install Expo CLI
```bash
npm install -g @expo/cli
```

#### 3. Start Mobile App
```bash
# Start Expo development server
expo start

# Run on Android
expo start --android

# Run on iOS
expo start --ios
```

## Database Configuration

### MySQL Setup
```sql
-- Create database
CREATE DATABASE hotel_reservation CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user
CREATE USER 'hotel_user'@'localhost' IDENTIFIED BY 'hotel_password';
GRANT ALL PRIVILEGES ON hotel_reservation.* TO 'hotel_user'@'localhost';
FLUSH PRIVILEGES;
```

### Environment Variables

#### Backend (.env)
```env
# Server
PORT=5000
NODE_ENV=development

# Database
DATABASE_URL="mysql://hotel_user:hotel_password@localhost:3306/hotel_reservation"

# JWT
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRE=7d

# Email (optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# File Upload
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=5242880

# Backup
BACKUP_PATH=./backups
BACKUP_RETENTION_DAYS=30
```

#### Web (.env)
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_APP_NAME=Hotel Reservation System
```

## Development Workflow

### 1. Database Migrations
```bash
# Create new migration
npx prisma migrate dev --name migration_name

# Reset database
npx prisma migrate reset

# Deploy migrations (production)
npx prisma migrate deploy
```

### 2. API Development
```bash
# Start backend with hot reload
npm run dev

# Test API endpoints
curl http://localhost:5000/health
```

### 3. Frontend Development
```bash
# Start web app with hot reload
npm start

# Run tests
npm test

# Build for production
npm run build
```

### 4. Mobile Development
```bash
# Start Expo development server
expo start

# Build for production
expo build:android
expo build:ios
```

## Production Deployment

### 1. Backend Deployment
```bash
# Build Docker image
docker build -t hotel-reservation-backend ./backend

# Run container
docker run -d \
  --name hotel-backend \
  -p 5000:5000 \
  -e NODE_ENV=production \
  -e DATABASE_URL="mysql://user:pass@host:3306/db" \
  hotel-reservation-backend
```

### 2. Web Deployment
```bash
# Build for production
npm run build

# Serve with nginx
docker run -d \
  --name hotel-web \
  -p 80:80 \
  -v $(pwd)/build:/usr/share/nginx/html \
  nginx:alpine
```

### 3. Database Backup
```bash
# Create backup
mysqldump -u username -p hotel_reservation > backup.sql

# Restore backup
mysql -u username -p hotel_reservation < backup.sql
```

## Troubleshooting

### Common Issues

#### 1. Database Connection Error
```bash
# Check database status
systemctl status mysql

# Check connection
mysql -u hotel_user -p -h localhost hotel_reservation
```

#### 2. Port Already in Use
```bash
# Find process using port
lsof -i :5000

# Kill process
kill -9 <PID>
```

#### 3. Prisma Client Error
```bash
# Regenerate Prisma client
npx prisma generate

# Reset database
npx prisma migrate reset
```

#### 4. Mobile App Issues
```bash
# Clear Expo cache
expo r -c

# Reset Metro bundler
npx react-native start --reset-cache
```

### Logs and Debugging

#### Backend Logs
```bash
# View logs
tail -f backend/logs/app.log

# Debug mode
DEBUG=* npm run dev
```

#### Web Logs
```bash
# Browser console
F12 -> Console tab

# Network requests
F12 -> Network tab
```

#### Mobile Logs
```bash
# Expo logs
expo logs

# React Native logs
npx react-native log-android
npx react-native log-ios
```

## Performance Optimization

### 1. Database Optimization
```sql
-- Add indexes
CREATE INDEX idx_reservations_user_id ON reservations(user_id);
CREATE INDEX idx_reservations_room_id ON reservations(room_id);
CREATE INDEX idx_reservations_check_in ON reservations(check_in);
```

### 2. Frontend Optimization
```bash
# Enable gzip compression
# Add to nginx.conf
gzip on;
gzip_types text/plain text/css application/json application/javascript;

# Enable caching
# Add cache headers for static assets
```

### 3. Mobile Optimization
```bash
# Enable Hermes (Android)
# Add to android/app/build.gradle
hermesEnabled true

# Optimize bundle size
expo export --platform android
```

## Security Considerations

### 1. Environment Variables
- Never commit .env files
- Use strong JWT secrets
- Rotate secrets regularly

### 2. Database Security
- Use strong passwords
- Enable SSL connections
- Regular backups

### 3. API Security
- Enable CORS properly
- Use rate limiting
- Validate all inputs

### 4. Frontend Security
- Use HTTPS in production
- Sanitize user inputs
- Implement CSP headers

## Monitoring and Maintenance

### 1. Health Checks
```bash
# Backend health
curl http://localhost:5000/health

# Database health
mysqladmin ping -h localhost -u hotel_user -p
```

### 2. Log Monitoring
```bash
# Monitor logs
tail -f logs/app.log | grep ERROR

# Log rotation
logrotate /etc/logrotate.d/hotel-reservation
```

### 3. Backup Strategy
```bash
# Daily backup script
#!/bin/bash
mysqldump -u hotel_user -p hotel_reservation > backup_$(date +%Y%m%d).sql
```

## Support and Documentation

### API Documentation
- Swagger UI: http://localhost:5000/api-docs
- Postman Collection: `docs/postman-collection.json`

### Additional Resources
- [Prisma Documentation](https://www.prisma.io/docs/)
- [React Documentation](https://reactjs.org/docs/)
- [React Native Documentation](https://reactnative.dev/docs/)
- [Expo Documentation](https://docs.expo.dev/)

### Getting Help
1. Check the logs first
2. Review this documentation
3. Search existing issues
4. Create a new issue with detailed information
