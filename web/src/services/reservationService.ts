import api from './api';
import { Reservation, ReservationFilters, ReservationForm } from '@/types';

class ReservationService {
  // Get all reservations with filtering and pagination
  async getReservations(filters: ReservationFilters = {}): Promise<any> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });

    return await api.getPaginated<Reservation>(`/reservations?${params.toString()}`);
  }

  // Get single reservation by ID
  async getReservation(id: string): Promise<Reservation> {
    return await api.get<Reservation>(`/reservations/${id}`);
  }

  // Create new reservation
  async createReservation(reservationData: ReservationForm): Promise<Reservation> {
    return await api.post<Reservation>('/reservations', reservationData);
  }

  // Update reservation
  async updateReservation(id: string, reservationData: Partial<ReservationForm>): Promise<Reservation> {
    return await api.put<Reservation>(`/reservations/${id}`, reservationData);
  }

  // Cancel reservation
  async cancelReservation(id: string): Promise<Reservation> {
    return await api.delete<Reservation>(`/reservations/${id}`);
  }

  // Check in guest
  async checkIn(id: string): Promise<Reservation> {
    return await api.put<Reservation>(`/reservations/${id}/checkin`);
  }

  // Check out guest
  async checkOut(id: string): Promise<Reservation> {
    return await api.put<Reservation>(`/reservations/${id}/checkout`);
  }

  // Get reservations by user
  async getUserReservations(userId: string, filters: Omit<ReservationFilters, 'userId'> = {}): Promise<any> {
    return await this.getReservations({ ...filters, userId });
  }

  // Get reservations by room
  async getRoomReservations(roomId: string, filters: Omit<ReservationFilters, 'roomId'> = {}): Promise<any> {
    return await this.getReservations({ ...filters, roomId });
  }

  // Get reservations by date range
  async getReservationsByDateRange(checkInFrom: string, checkInTo: string, filters: Omit<ReservationFilters, 'checkInFrom' | 'checkInTo'> = {}): Promise<any> {
    return await this.getReservations({ ...filters, checkInFrom, checkInTo });
  }

  // Get reservations by status
  async getReservationsByStatus(status: string, filters: Omit<ReservationFilters, 'status'> = {}): Promise<any> {
    return await this.getReservations({ ...filters, status });
  }

  // Get today's check-ins
  async getTodaysCheckIns(): Promise<Reservation[]> {
    const today = new Date().toISOString().split('T')[0];
    const response = await this.getReservationsByDateRange(today, today);
    return response.data.filter((res: Reservation) => 
      res.checkIn.split('T')[0] === today && res.status === 'CONFIRMED'
    );
  }

  // Get today's check-outs
  async getTodaysCheckOuts(): Promise<Reservation[]> {
    const today = new Date().toISOString().split('T')[0];
    const response = await this.getReservationsByDateRange(today, today);
    return response.data.filter((res: Reservation) => 
      res.checkOut.split('T')[0] === today && res.status === 'CHECKED_IN'
    );
  }

  // Get current guests (checked in)
  async getCurrentGuests(): Promise<Reservation[]> {
    const response = await this.getReservationsByStatus('CHECKED_IN');
    return response.data;
  }

  // Get pending reservations
  async getPendingReservations(): Promise<Reservation[]> {
    const response = await this.getReservationsByStatus('PENDING');
    return response.data;
  }

  // Get confirmed reservations
  async getConfirmedReservations(): Promise<Reservation[]> {
    const response = await this.getReservationsByStatus('CONFIRMED');
    return response.data;
  }

  // Get reservation statistics
  async getReservationStats(): Promise<any> {
    const allReservations = await this.getReservations({ limit: 1000 });
    const reservations = allReservations.data;

    const stats = {
      total: reservations.length,
      pending: reservations.filter(r => r.status === 'PENDING').length,
      confirmed: reservations.filter(r => r.status === 'CONFIRMED').length,
      checkedIn: reservations.filter(r => r.status === 'CHECKED_IN').length,
      checkedOut: reservations.filter(r => r.status === 'CHECKED_OUT').length,
      cancelled: reservations.filter(r => r.status === 'CANCELLED').length,
      noShow: reservations.filter(r => r.status === 'NO_SHOW').length,
      totalRevenue: reservations.reduce((sum, r) => sum + r.totalPrice, 0),
      averageRevenue: 0,
      byStatus: {} as Record<string, number>,
      byPaymentStatus: {} as Record<string, number>,
    };

    // Calculate statistics
    reservations.forEach(reservation => {
      // By status
      stats.byStatus[reservation.status] = (stats.byStatus[reservation.status] || 0) + 1;
      
      // By payment status
      stats.byPaymentStatus[reservation.paymentStatus] = (stats.byPaymentStatus[reservation.paymentStatus] || 0) + 1;
    });

    stats.averageRevenue = reservations.length > 0 ? stats.totalRevenue / reservations.length : 0;

    return stats;
  }

  // Get monthly reservation trends
  async getMonthlyTrends(year: number): Promise<Array<{ month: number; count: number; revenue: number }>> {
    const startOfYear = new Date(year, 0, 1).toISOString();
    const endOfYear = new Date(year, 11, 31).toISOString();
    
    const response = await this.getReservationsByDateRange(startOfYear, endOfYear);
    const reservations = response.data;

    const monthlyData = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      count: 0,
      revenue: 0,
    }));

    reservations.forEach((reservation: Reservation) => {
      const month = new Date(reservation.createdAt).getMonth();
      monthlyData[month].count++;
      monthlyData[month].revenue += reservation.totalPrice;
    });

    return monthlyData;
  }

  // Search reservations
  async searchReservations(query: string, filters: ReservationFilters = {}): Promise<Reservation[]> {
    const response = await this.getReservations({ ...filters, limit: 1000 });
    
    if (!query.trim()) {
      return response.data;
    }

    const searchTerm = query.toLowerCase();
    return response.data.filter((reservation: Reservation) => 
      reservation.reservationId.toLowerCase().includes(searchTerm) ||
      reservation.user?.firstName?.toLowerCase().includes(searchTerm) ||
      reservation.user?.lastName?.toLowerCase().includes(searchTerm) ||
      reservation.user?.email?.toLowerCase().includes(searchTerm) ||
      reservation.room?.roomNumber?.toLowerCase().includes(searchTerm)
    );
  }

  // Get revenue by date range
  async getRevenueByDateRange(startDate: string, endDate: string): Promise<number> {
    const response = await this.getReservationsByDateRange(startDate, endDate);
    return response.data.reduce((sum: number, reservation: Reservation) => sum + reservation.totalPrice, 0);
  }

  // Get occupancy rate for date range
  async getOccupancyRate(startDate: string, endDate: string): Promise<number> {
    const response = await this.getReservationsByDateRange(startDate, endDate);
    const reservations = response.data;
    
    // This is a simplified calculation
    // In a real application, you'd need to consider room capacity and actual occupancy
    const totalRooms = 100; // This should come from room service
    const occupiedRooms = new Set(reservations.map((r: Reservation) => r.roomId)).size;
    
    return totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;
  }

  // Bulk update reservation status
  async bulkUpdateStatus(reservationIds: string[], status: string): Promise<void> {
    const promises = reservationIds.map(id => 
      this.updateReservation(id, { status })
    );
    
    await Promise.all(promises);
  }

  // Get reservation by reservation ID (custom ID)
  async getReservationByReservationId(reservationId: string): Promise<Reservation> {
    const response = await this.getReservations({ limit: 1000 });
    const reservation = response.data.find((r: Reservation) => r.reservationId === reservationId);
    
    if (!reservation) {
      throw new Error('Reservation not found');
    }
    
    return reservation;
  }

  // Get upcoming reservations (next 7 days)
  async getUpcomingReservations(): Promise<Reservation[]> {
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const response = await this.getReservationsByDateRange(
      today.toISOString().split('T')[0],
      nextWeek.toISOString().split('T')[0]
    );
    
    return response.data.filter((res: Reservation) => 
      res.status === 'CONFIRMED' && new Date(res.checkIn) >= today
    );
  }
}

export default new ReservationService();
