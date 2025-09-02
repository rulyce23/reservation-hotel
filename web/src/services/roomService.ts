import api from './api';
import { Room, RoomFilters, RoomForm } from '@/types';

class RoomService {
  // Get all rooms with filtering and pagination
  async getRooms(filters: RoomFilters = {}): Promise<any> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });

    return await api.getPaginated<Room>(`/rooms?${params.toString()}`);
  }

  // Get single room by ID
  async getRoom(id: string): Promise<Room> {
    return await api.get<Room>(`/rooms/${id}`);
  }

  // Create new room
  async createRoom(roomData: RoomForm): Promise<Room> {
    return await api.post<Room>('/rooms', roomData);
  }

  // Update room
  async updateRoom(id: string, roomData: Partial<RoomForm>): Promise<Room> {
    return await api.put<Room>(`/rooms/${id}`, roomData);
  }

  // Delete room
  async deleteRoom(id: string): Promise<void> {
    return await api.delete<void>(`/rooms/${id}`);
  }

  // Check room availability
  async checkAvailability(roomId: string, checkIn: string, checkOut: string): Promise<any> {
    const params = new URLSearchParams({
      checkIn,
      checkOut,
    });

    return await api.get(`/rooms/${roomId}/availability?${params.toString()}`);
  }

  // Get available rooms for date range
  async getAvailableRooms(checkIn: string, checkOut: string, filters: Omit<RoomFilters, 'available'> = {}): Promise<Room[]> {
    const allRooms = await this.getRooms({ ...filters, limit: 1000 });
    
    const availableRooms: Room[] = [];
    
    for (const room of allRooms.data) {
      try {
        const availability = await this.checkAvailability(room.id, checkIn, checkOut);
        if (availability.isAvailable) {
          availableRooms.push(room);
        }
      } catch (error) {
        console.warn(`Error checking availability for room ${room.roomNumber}:`, error);
      }
    }
    
    return availableRooms;
  }

  // Get rooms by type
  async getRoomsByType(roomType: string): Promise<Room[]> {
    const response = await this.getRooms({ roomType, limit: 1000 });
    return response.data;
  }

  // Get rooms by floor
  async getRoomsByFloor(floor: number): Promise<Room[]> {
    const response = await this.getRooms({ floor, limit: 1000 });
    return response.data;
  }

  // Get room statistics
  async getRoomStats(): Promise<any> {
    const allRooms = await this.getRooms({ limit: 1000 });
    const rooms = allRooms.data;

    const stats = {
      total: rooms.length,
      available: rooms.filter(room => room.isAvailable).length,
      occupied: rooms.filter(room => !room.isAvailable).length,
      byType: {} as Record<string, number>,
      byFloor: {} as Record<number, number>,
      averagePrice: 0,
    };

    // Calculate statistics
    let totalPrice = 0;
    rooms.forEach(room => {
      // By type
      stats.byType[room.roomType] = (stats.byType[room.roomType] || 0) + 1;
      
      // By floor
      stats.byFloor[room.floor] = (stats.byFloor[room.floor] || 0) + 1;
      
      // Total price for average
      totalPrice += room.price;
    });

    stats.averagePrice = rooms.length > 0 ? totalPrice / rooms.length : 0;

    return stats;
  }

  // Search rooms
  async searchRooms(query: string, filters: RoomFilters = {}): Promise<Room[]> {
    const response = await this.getRooms({ ...filters, limit: 1000 });
    
    if (!query.trim()) {
      return response.data;
    }

    const searchTerm = query.toLowerCase();
    return response.data.filter(room => 
      room.roomNumber.toLowerCase().includes(searchTerm) ||
      room.roomType.toLowerCase().includes(searchTerm) ||
      room.description?.toLowerCase().includes(searchTerm) ||
      room.amenities.some(amenity => amenity.toLowerCase().includes(searchTerm))
    );
  }

  // Get room types with counts
  async getRoomTypes(): Promise<Array<{ type: string; count: number; available: number }>> {
    const response = await this.getRooms({ limit: 1000 });
    const rooms = response.data;

    const typeMap = new Map<string, { count: number; available: number }>();

    rooms.forEach(room => {
      const existing = typeMap.get(room.roomType) || { count: 0, available: 0 };
      typeMap.set(room.roomType, {
        count: existing.count + 1,
        available: existing.available + (room.isAvailable ? 1 : 0),
      });
    });

    return Array.from(typeMap.entries()).map(([type, stats]) => ({
      type,
      ...stats,
    }));
  }

  // Get floors with room counts
  async getFloors(): Promise<Array<{ floor: number; count: number; available: number }>> {
    const response = await this.getRooms({ limit: 1000 });
    const rooms = response.data;

    const floorMap = new Map<number, { count: number; available: number }>();

    rooms.forEach(room => {
      const existing = floorMap.get(room.floor) || { count: 0, available: 0 };
      floorMap.set(room.floor, {
        count: existing.count + 1,
        available: existing.available + (room.isAvailable ? 1 : 0),
      });
    });

    return Array.from(floorMap.entries())
      .map(([floor, stats]) => ({
        floor,
        ...stats,
      }))
      .sort((a, b) => a.floor - b.floor);
  }

  // Bulk update room availability
  async bulkUpdateAvailability(roomIds: string[], isAvailable: boolean): Promise<void> {
    const promises = roomIds.map(id => 
      this.updateRoom(id, { isAvailable })
    );
    
    await Promise.all(promises);
  }

  // Get room amenities list
  async getRoomAmenities(): Promise<string[]> {
    const response = await this.getRooms({ limit: 1000 });
    const rooms = response.data;

    const amenitiesSet = new Set<string>();
    rooms.forEach(room => {
      room.amenities.forEach(amenity => amenitiesSet.add(amenity));
    });

    return Array.from(amenitiesSet).sort();
  }
}

export default new RoomService();
