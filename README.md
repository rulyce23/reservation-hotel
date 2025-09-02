# Hotel Reservation System 2025

Aplikasi reservasi hotel modern dengan fitur lengkap untuk web dan mobile.

## Fitur Utama

### Web Application (React)
- ✅ Dashboard modern dan responsive
- ✅ Manajemen kamar hotel
- ✅ Sistem reservasi real-time
- ✅ Filter dan pagination data (10-100 per halaman)
- ✅ Export ke PDF dan Excel
- ✅ Backup data (SQL dan Excel)
- ✅ Multi-database support (JSON, SQLite, MySQL)

### Mobile Application (React Native)
- ✅ Interface mobile yang responsive
- ✅ Booking kamar dengan mudah
- ✅ Notifikasi real-time
- ✅ Offline capability

### Backend API
- ✅ RESTful API dengan Node.js/Express
- ✅ Database abstraction layer
- ✅ Authentication & Authorization
- ✅ File upload untuk gambar
- ✅ Email notifications

## Database Support
- **JSON**: Untuk development dan testing
- **SQLite**: Untuk aplikasi standalone
- **MySQL**: Untuk production (phpMyAdmin compatible)

## Teknologi Stack

### Frontend
- React 18+ dengan TypeScript
- Material-UI (MUI) untuk komponen modern
- React Query untuk state management
- Chart.js untuk dashboard analytics
- React Router untuk navigation

### Backend
- Node.js dengan Express
- Prisma ORM untuk database management
- JWT untuk authentication
- Multer untuk file upload
- Nodemailer untuk email notifications

### Mobile
- React Native dengan Expo
- NativeBase untuk UI components
- AsyncStorage untuk local storage

## Instalasi

### Backend
```bash
cd backend
npm install
npm run dev
```

### Web Frontend
```bash
cd web
npm install
npm start
```

### Mobile App
```bash
cd mobile
npm install
expo start
```

## Database Setup

### MySQL (Production)
1. Buat database `hotel_reservation`
2. Import schema dari `database/mysql/schema.sql`
3. Update konfigurasi di `backend/.env`

### SQLite (Development)
```bash
cd backend
npx prisma migrate dev
```

### JSON (Testing)
Data akan tersimpan otomatis di `backend/data/`

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login user
- `POST /api/auth/register` - Register user
- `POST /api/auth/logout` - Logout user

### Rooms
- `GET /api/rooms` - Get all rooms
- `POST /api/rooms` - Create room
- `PUT /api/rooms/:id` - Update room
- `DELETE /api/rooms/:id` - Delete room

### Reservations
- `GET /api/reservations` - Get all reservations
- `POST /api/reservations` - Create reservation
- `PUT /api/reservations/:id` - Update reservation
- `DELETE /api/reservations/:id` - Cancel reservation

### Reports & Export
- `GET /api/reports/daily` - Daily report
- `GET /api/reports/monthly` - Monthly report
- `POST /api/export/pdf` - Export to PDF
- `POST /api/export/excel` - Export to Excel

### Backup
- `POST /api/backup/sql` - Create SQL backup
- `POST /api/backup/excel` - Create Excel backup
- `GET /api/backup/list` - List all backups

## Fitur Khusus 2025

### AI-Powered Features
- Smart room recommendations
- Dynamic pricing suggestions
- Customer behavior analytics

### Modern UI/UX
- Dark/Light mode toggle
- Progressive Web App (PWA)
- Real-time notifications
- Interactive charts and graphs

### Advanced Filtering
- Date range filtering
- Room type filtering
- Price range filtering
- Guest count filtering
- Amenities filtering

### Export & Reporting
- PDF reports dengan chart
- Excel dengan multiple sheets
- Automated daily/monthly reports
- Custom date range reports

## Security Features
- JWT authentication
- Role-based access control
- Input validation dan sanitization
- Rate limiting
- CORS protection
- SQL injection prevention

## Performance Optimizations
- Database indexing
- Caching dengan Redis
- Image optimization
- Lazy loading
- Code splitting
- Service worker untuk PWA

## Deployment

### Production
```bash
# Build production
npm run build

# Deploy dengan PM2
pm2 start ecosystem.config.js
```

### Docker
```bash
docker-compose up -d
```

## Monitoring
- Health check endpoints
- Error logging
- Performance metrics
- User analytics

## License
MIT License
