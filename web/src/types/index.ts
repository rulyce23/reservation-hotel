// User types
export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type UserRole = 'ADMIN' | 'MANAGER' | 'RECEPTIONIST' | 'GUEST';

// Room types
export interface Room {
  id: string;
  roomNumber: string;
  roomType: RoomType;
  floor: number;
  capacity: number;
  price: number;
  description?: string;
  amenities: string[];
  images: string[];
  isAvailable: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type RoomType = 'SINGLE' | 'DOUBLE' | 'TWIN' | 'SUITE' | 'DELUXE' | 'PRESIDENTIAL';

// Reservation types
export interface Reservation {
  id: string;
  reservationId: string;
  userId: string;
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalPrice: number;
  status: ReservationStatus;
  paymentStatus: PaymentStatus;
  specialRequests?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
  room?: Room;
}

export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | 'NO_SHOW';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'PARTIAL';
export type PaymentMethod = 'CASH' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'BANK_TRANSFER' | 'DIGITAL_WALLET' | 'VOUCHER';

// Payment types
export interface Payment {
  id: string;
  reservationId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionId?: string;
  paymentDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Review types
export interface Review {
  id: string;
  userId: string;
  roomId: string;
  rating: number;
  comment?: string;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
  user?: User;
  room?: Room;
}

// Backup types
export interface Backup {
  id: string;
  filename: string;
  type: BackupType;
  size: number;
  sizeFormatted?: string;
  description?: string;
  downloadUrl?: string;
  createdAt: string;
}

export type BackupType = 'SQL' | 'EXCEL' | 'JSON' | 'FULL';

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  details?: any;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  data: T[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

// Filter types
export interface RoomFilters {
  page?: number;
  limit?: number;
  roomType?: RoomType;
  minPrice?: number;
  maxPrice?: number;
  minCapacity?: number;
  floor?: number;
  available?: boolean;
  sortBy?: 'price' | 'capacity' | 'roomNumber' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export interface ReservationFilters {
  page?: number;
  limit?: number;
  status?: ReservationStatus;
  paymentStatus?: PaymentStatus;
  userId?: string;
  roomId?: string;
  checkInFrom?: string;
  checkInTo?: string;
  sortBy?: 'checkIn' | 'checkOut' | 'createdAt' | 'totalPrice';
  sortOrder?: 'asc' | 'desc';
}

export interface UserFilters {
  page?: number;
  limit?: number;
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  sortBy?: 'email' | 'username' | 'firstName' | 'lastName' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

// Dashboard types
export interface DashboardStats {
  overview: {
    totalRooms: number;
    availableRooms: number;
    totalUsers: number;
    totalReservations: number;
    occupancyRate: number;
  };
  reservations: {
    total: number;
    pending: number;
    confirmed: number;
    checkedIn: number;
    monthly: number;
    yearly: number;
  };
  revenue: {
    total: number;
    monthly: number;
    yearly: number;
  };
  roomTypes: Record<RoomType, { total: number; available: number }>;
  recentReservations: Reservation[];
}

// Report types
export interface DailyReport {
  date: string;
  checkIns: number;
  checkOuts: number;
  totalGuests: number;
  totalRevenue: number;
  occupiedRooms: number;
  totalRooms: number;
  occupancyRate: number;
  reservations: Reservation[];
}

export interface MonthlyReport {
  period: {
    year: number;
    month: number;
    monthName: string;
  };
  summary: {
    totalReservations: number;
    totalRevenue: number;
    totalGuests: number;
    averageRevenue: number;
  };
  statusStats: Record<ReservationStatus, number>;
  roomTypeStats: Record<RoomType, number>;
  dailyStats: Record<number, {
    reservations: number;
    revenue: number;
    guests: number;
  }>;
}

export interface YearlyReport {
  year: number;
  summary: {
    totalReservations: number;
    totalRevenue: number;
    totalGuests: number;
    averageRevenue: number;
  };
  monthlyStats: Record<number, {
    monthName: string;
    reservations: number;
    revenue: number;
    guests: number;
  }>;
  roomTypeStats: Record<RoomType, {
    reservations: number;
    revenue: number;
    guests: number;
  }>;
}

export interface OccupancyReport {
  period: {
    dateFrom: string;
    dateTo: string;
  };
  summary: {
    totalRooms: number;
    overallOccupancyRate: number;
    totalOccupiedDays: number;
    totalPossibleDays: number;
  };
  roomOccupancy: Array<{
    roomId: string;
    roomNumber: string;
    roomType: RoomType;
    occupiedDays: number;
    totalDays: number;
    occupancyRate: number;
    reservations: number;
  }>;
}

// Form types
export interface LoginForm {
  email: string;
  password: string;
}

export interface RegisterForm {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  username: string;
  phone?: string;
}

export interface RoomForm {
  roomNumber: string;
  roomType: RoomType;
  floor: number;
  capacity: number;
  price: number;
  description?: string;
  amenities: string[];
  images: string[];
}

export interface ReservationForm {
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  specialRequests?: string;
}

export interface UserForm {
  email: string;
  firstName: string;
  lastName: string;
  username: string;
  phone?: string;
  role?: UserRole;
  password?: string;
}

// Auth types
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginResponse {
  user: User;
  token: string;
}

// Export types
export interface ExportOptions {
  type: 'reservations' | 'rooms' | 'users' | 'reports' | 'full';
  filters?: any;
  dateFrom?: string;
  dateTo?: string;
}

// Theme types
export interface Theme {
  mode: 'light' | 'dark';
  primaryColor: string;
  secondaryColor: string;
}

// Notification types
export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  duration?: number;
  timestamp: string;
}

// Chart data types
export interface ChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string | string[];
    borderWidth?: number;
  }>;
}

// Table column types
export interface TableColumn<T = any> {
  id: string;
  label: string;
  minWidth?: number;
  align?: 'left' | 'right' | 'center';
  format?: (value: any, row: T) => string | React.ReactNode;
  sortable?: boolean;
  filterable?: boolean;
}

// Search and filter types
export interface SearchParams {
  query?: string;
  filters?: Record<string, any>;
  sort?: {
    field: string;
    direction: 'asc' | 'desc';
  };
  pagination?: {
    page: number;
    limit: number;
  };
}
