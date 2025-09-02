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

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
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

// Navigation types
export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Main: undefined;
  RoomDetails: { roomId: string };
  Booking: { roomId: string };
};

export type TabParamList = {
  Dashboard: undefined;
  Rooms: undefined;
  Reservations: undefined;
  Profile: undefined;
};
