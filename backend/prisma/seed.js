const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@hotel.com' },
    update: {},
    create: {
      email: 'admin@hotel.com',
      username: 'admin',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
      phone: '+1234567890',
      isActive: true,
    },
  });

  // Create manager user
  const managerPassword = await bcrypt.hash('manager123', 12);
  const manager = await prisma.user.upsert({
    where: { email: 'manager@hotel.com' },
    update: {},
    create: {
      email: 'manager@hotel.com',
      username: 'manager',
      password: managerPassword,
      firstName: 'Manager',
      lastName: 'User',
      role: 'MANAGER',
      phone: '+1234567891',
      isActive: true,
    },
  });

  // Create receptionist user
  const receptionistPassword = await bcrypt.hash('receptionist123', 12);
  const receptionist = await prisma.user.upsert({
    where: { email: 'receptionist@hotel.com' },
    update: {},
    create: {
      email: 'receptionist@hotel.com',
      username: 'receptionist',
      password: receptionistPassword,
      firstName: 'Receptionist',
      lastName: 'User',
      role: 'RECEPTIONIST',
      phone: '+1234567892',
      isActive: true,
    },
  });

  // Create guest user
  const guestPassword = await bcrypt.hash('guest123', 12);
  const guest = await prisma.user.upsert({
    where: { email: 'guest@hotel.com' },
    update: {},
    create: {
      email: 'guest@hotel.com',
      username: 'guest',
      password: guestPassword,
      firstName: 'Guest',
      lastName: 'User',
      role: 'GUEST',
      phone: '+1234567893',
      isActive: true,
    },
  });

  console.log('✅ Users created:', { admin: admin.email, manager: manager.email, receptionist: receptionist.email, guest: guest.email });

  // Create rooms
  const roomTypes = ['SINGLE', 'DOUBLE', 'TWIN', 'SUITE', 'DELUXE', 'PRESIDENTIAL'];
  const amenities = [
    'WiFi',
    'Air Conditioning',
    'TV',
    'Mini Bar',
    'Room Service',
    'Safe',
    'Balcony',
    'Ocean View',
    'City View',
    'Parking',
    'Restaurant',
    'Pool',
    'Fitness Center',
    'Spa',
    'Business Center'
  ];

  const rooms = [];
  
  // Create rooms for each floor (1-10)
  for (let floor = 1; floor <= 10; floor++) {
    const roomsPerFloor = floor <= 5 ? 20 : 15; // More rooms on lower floors
    
    for (let roomNum = 1; roomNum <= roomsPerFloor; roomNum++) {
      const roomNumber = `${floor}${roomNum.toString().padStart(2, '0')}`;
      const roomType = roomTypes[Math.floor(Math.random() * roomTypes.length)];
      
      // Base price by room type
      const basePrices = {
        'SINGLE': 80,
        'DOUBLE': 120,
        'TWIN': 120,
        'SUITE': 200,
        'DELUXE': 300,
        'PRESIDENTIAL': 500
      };
      
      const basePrice = basePrices[roomType];
      const price = basePrice + (floor * 10); // Higher floors cost more
      
      // Random amenities
      const roomAmenities = amenities
        .sort(() => 0.5 - Math.random())
        .slice(0, Math.floor(Math.random() * 6) + 3); // 3-8 amenities
      
      const room = await prisma.room.create({
        data: {
          roomNumber,
          roomType,
          floor,
          capacity: roomType === 'SINGLE' ? 1 : roomType === 'DOUBLE' || roomType === 'TWIN' ? 2 : 4,
          price,
          description: `Beautiful ${roomType.toLowerCase()} room on floor ${floor} with modern amenities.`,
          amenities: JSON.stringify(roomAmenities),
          images: JSON.stringify([
            `https://via.placeholder.com/400x300/2196f3/ffffff?text=Room+${roomNumber}`,
            `https://via.placeholder.com/400x300/4caf50/ffffff?text=Room+${roomNumber}+2`,
            `https://via.placeholder.com/400x300/ff9800/ffffff?text=Room+${roomNumber}+3`
          ]),
          isAvailable: Math.random() > 0.3, // 70% available
          isActive: true,
        },
      });
      
      rooms.push(room);
    }
  }

  console.log(`✅ Created ${rooms.length} rooms`);

  // Create sample reservations
  const reservations = [];
  const statuses = ['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'];
  const paymentStatuses = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'];
  
  for (let i = 0; i < 50; i++) {
    const room = rooms[Math.floor(Math.random() * rooms.length)];
    const user = [guest, admin, manager, receptionist][Math.floor(Math.random() * 4)];
    
    const checkIn = new Date();
    checkIn.setDate(checkIn.getDate() + Math.floor(Math.random() * 30)); // Next 30 days
    
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkOut.getDate() + Math.floor(Math.random() * 7) + 1); // 1-7 nights
    
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    const totalPrice = room.price * nights;
    
    const reservation = await prisma.reservation.create({
      data: {
        reservationId: `RES-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
        userId: user.id,
        roomId: room.id,
        checkIn,
        checkOut,
        guests: Math.floor(Math.random() * room.capacity) + 1,
        totalPrice,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        paymentStatus: paymentStatuses[Math.floor(Math.random() * paymentStatuses.length)],
        specialRequests: Math.random() > 0.7 ? 'Late check-in requested' : null,
        notes: Math.random() > 0.8 ? 'VIP guest' : null,
      },
    });
    
    reservations.push(reservation);
  }

  console.log(`✅ Created ${reservations.length} reservations`);

  // Create sample reviews
  for (let i = 0; i < 30; i++) {
    const room = rooms[Math.floor(Math.random() * rooms.length)];
    const user = [guest, admin, manager, receptionist][Math.floor(Math.random() * 4)];
    
    await prisma.review.create({
      data: {
        userId: user.id,
        roomId: room.id,
        rating: Math.floor(Math.random() * 5) + 1, // 1-5 stars
        comment: Math.random() > 0.3 ? [
          'Excellent room with great amenities!',
          'Very comfortable and clean.',
          'Amazing view from the room.',
          'Perfect for business trips.',
          'Great value for money.',
          'Could be better.',
          'Not what I expected.',
          'Outstanding service!'
        ][Math.floor(Math.random() * 8)] : null,
        isVisible: Math.random() > 0.1, // 90% visible
      },
    });
  }

  console.log('✅ Created 30 reviews');

  // Create system settings
  const settings = [
    { key: 'hotel_name', value: 'Grand Hotel Paradise', type: 'string', description: 'Hotel name' },
    { key: 'hotel_address', value: '123 Paradise Street, Beach City, BC 12345', type: 'string', description: 'Hotel address' },
    { key: 'hotel_phone', value: '+1-555-123-4567', type: 'string', description: 'Hotel phone number' },
    { key: 'hotel_email', value: 'info@grandhotelparadise.com', type: 'string', description: 'Hotel email' },
    { key: 'check_in_time', value: '15:00', type: 'string', description: 'Standard check-in time' },
    { key: 'check_out_time', value: '11:00', type: 'string', description: 'Standard check-out time' },
    { key: 'cancellation_hours', value: '24', type: 'number', description: 'Hours before check-in for free cancellation' },
    { key: 'max_guests_per_room', value: '4', type: 'number', description: 'Maximum guests per room' },
    { key: 'currency', value: 'USD', type: 'string', description: 'Default currency' },
    { key: 'timezone', value: 'America/New_York', type: 'string', description: 'Hotel timezone' },
  ];

  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  console.log('✅ Created system settings');

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Demo Credentials:');
  console.log('Admin: admin@hotel.com / admin123');
  console.log('Manager: manager@hotel.com / manager123');
  console.log('Receptionist: receptionist@hotel.com / receptionist123');
  console.log('Guest: guest@hotel.com / guest123');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
