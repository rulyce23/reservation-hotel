const express = require('express');
const { query, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const databaseService = require('../services/databaseService');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Get dashboard statistics
// @route   GET /api/reports/dashboard
// @access  Private (Staff only)
router.get('/dashboard', protect, authorize('ADMIN', 'MANAGER', 'RECEPTIONIST'), async (req, res) => {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    // Get basic counts
    const totalRooms = await databaseService.count('room', { where: { isActive: true } });
    const availableRooms = await databaseService.count('room', { 
      where: { isActive: true, isAvailable: true } 
    });
    const totalUsers = await databaseService.count('user', { where: { isActive: true } });

    // Get reservation statistics
    const totalReservations = await databaseService.count('reservation');
    const pendingReservations = await databaseService.count('reservation', {
      where: { status: 'PENDING' }
    });
    const confirmedReservations = await databaseService.count('reservation', {
      where: { status: 'CONFIRMED' }
    });
    const checkedInReservations = await databaseService.count('reservation', {
      where: { status: 'CHECKED_IN' }
    });

    // Get monthly reservations
    const monthlyReservations = await databaseService.count('reservation', {
      where: {
        createdAt: {
          gte: startOfMonth
        }
      }
    });

    // Get yearly reservations
    const yearlyReservations = await databaseService.count('reservation', {
      where: {
        createdAt: {
          gte: startOfYear
        }
      }
    });

    // Calculate revenue
    const allReservations = await databaseService.findMany('reservation', {
      select: { totalPrice: true, status: true, createdAt: true }
    });

    const totalRevenue = allReservations.reduce((sum, res) => sum + res.totalPrice, 0);
    const monthlyRevenue = allReservations
      .filter(res => new Date(res.createdAt) >= startOfMonth)
      .reduce((sum, res) => sum + res.totalPrice, 0);
    const yearlyRevenue = allReservations
      .filter(res => new Date(res.createdAt) >= startOfYear)
      .reduce((sum, res) => sum + res.totalPrice, 0);

    // Calculate occupancy rate
    const occupancyRate = totalRooms > 0 ? (checkedInReservations / totalRooms) * 100 : 0;

    // Get recent reservations
    const recentReservations = await databaseService.findMany('reservation', {
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    // Get room type statistics
    const rooms = await databaseService.findMany('room', {
      where: { isActive: true },
      select: { roomType: true, isAvailable: true }
    });

    const roomTypeStats = rooms.reduce((acc, room) => {
      if (!acc[room.roomType]) {
        acc[room.roomType] = { total: 0, available: 0 };
      }
      acc[room.roomType].total++;
      if (room.isAvailable) {
        acc[room.roomType].available++;
      }
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        overview: {
          totalRooms,
          availableRooms,
          totalUsers,
          totalReservations,
          occupancyRate: Math.round(occupancyRate * 100) / 100
        },
        reservations: {
          total: totalReservations,
          pending: pendingReservations,
          confirmed: confirmedReservations,
          checkedIn: checkedInReservations,
          monthly: monthlyReservations,
          yearly: yearlyReservations
        },
        revenue: {
          total: Math.round(totalRevenue * 100) / 100,
          monthly: Math.round(monthlyRevenue * 100) / 100,
          yearly: Math.round(yearlyRevenue * 100) / 100
        },
        roomTypes: roomTypeStats,
        recentReservations
      }
    });
  } catch (error) {
    logger.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while getting dashboard statistics'
    });
  }
});

// @desc    Get daily report
// @route   GET /api/reports/daily
// @access  Private (Staff only)
router.get('/daily', protect, authorize('ADMIN', 'MANAGER', 'RECEPTIONIST'), [
  query('date').optional().isISO8601()
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const reportDate = req.query.date ? new Date(req.query.date) : new Date();
    const startOfDay = new Date(reportDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(reportDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Get reservations for the day
    const reservations = await databaseService.findMany('reservation', {
      where: {
        OR: [
          {
            checkIn: {
              gte: startOfDay,
              lte: endOfDay
            }
          },
          {
            checkOut: {
              gte: startOfDay,
              lte: endOfDay
            }
          },
          {
            AND: [
              { checkIn: { lte: startOfDay } },
              { checkOut: { gte: endOfDay } }
            ]
          }
        ]
      }
    });

    // Calculate statistics
    const checkIns = reservations.filter(r => 
      new Date(r.checkIn).toDateString() === reportDate.toDateString()
    ).length;

    const checkOuts = reservations.filter(r => 
      new Date(r.checkOut).toDateString() === reportDate.toDateString()
    ).length;

    const totalGuests = reservations.reduce((sum, r) => sum + r.guests, 0);
    const totalRevenue = reservations.reduce((sum, r) => sum + r.totalPrice, 0);

    // Get room occupancy
    const occupiedRooms = reservations.filter(r => 
      r.status === 'CHECKED_IN' || 
      (new Date(r.checkIn) <= reportDate && new Date(r.checkOut) > reportDate)
    ).length;

    const totalRooms = await databaseService.count('room', { where: { isActive: true } });
    const occupancyRate = totalRooms > 0 ? (occupiedRooms / totalRooms) * 100 : 0;

    res.json({
      success: true,
      data: {
        date: reportDate.toISOString().split('T')[0],
        checkIns,
        checkOuts,
        totalGuests,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        occupiedRooms,
        totalRooms,
        occupancyRate: Math.round(occupancyRate * 100) / 100,
        reservations
      }
    });
  } catch (error) {
    logger.error('Daily report error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while generating daily report'
    });
  }
});

// @desc    Get monthly report
// @route   GET /api/reports/monthly
// @access  Private (Staff only)
router.get('/monthly', protect, authorize('ADMIN', 'MANAGER', 'RECEPTIONIST'), [
  query('year').optional().isInt({ min: 2020, max: 2030 }),
  query('month').optional().isInt({ min: 1, max: 12 })
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const year = parseInt(req.query.year) || new Date().getFullYear();
    const month = parseInt(req.query.month) || new Date().getMonth() + 1;

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    // Get reservations for the month
    const reservations = await databaseService.findMany('reservation', {
      where: {
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth
        }
      }
    });

    // Calculate statistics
    const totalReservations = reservations.length;
    const totalRevenue = reservations.reduce((sum, r) => sum + r.totalPrice, 0);
    const totalGuests = reservations.reduce((sum, r) => sum + r.guests, 0);

    // Group by status
    const statusStats = reservations.reduce((acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    }, {});

    // Group by room type
    const roomTypeStats = {};
    for (const reservation of reservations) {
      const room = await databaseService.findUnique('room', {
        where: { id: reservation.roomId }
      });
      if (room) {
        roomTypeStats[room.roomType] = (roomTypeStats[room.roomType] || 0) + 1;
      }
    }

    // Daily breakdown
    const dailyStats = {};
    for (let day = 1; day <= endOfMonth.getDate(); day++) {
      const dayDate = new Date(year, month - 1, day);
      const dayReservations = reservations.filter(r => 
        new Date(r.createdAt).toDateString() === dayDate.toDateString()
      );
      
      dailyStats[day] = {
        reservations: dayReservations.length,
        revenue: dayReservations.reduce((sum, r) => sum + r.totalPrice, 0),
        guests: dayReservations.reduce((sum, r) => sum + r.guests, 0)
      };
    }

    res.json({
      success: true,
      data: {
        period: {
          year,
          month,
          monthName: startOfMonth.toLocaleString('default', { month: 'long' })
        },
        summary: {
          totalReservations,
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          totalGuests,
          averageRevenue: totalReservations > 0 ? Math.round((totalRevenue / totalReservations) * 100) / 100 : 0
        },
        statusStats,
        roomTypeStats,
        dailyStats
      }
    });
  } catch (error) {
    logger.error('Monthly report error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while generating monthly report'
    });
  }
});

// @desc    Get yearly report
// @route   GET /api/reports/yearly
// @access  Private (Staff only)
router.get('/yearly', protect, authorize('ADMIN', 'MANAGER', 'RECEPTIONIST'), [
  query('year').optional().isInt({ min: 2020, max: 2030 })
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const year = parseInt(req.query.year) || new Date().getFullYear();
    const startOfYear = new Date(year, 0, 1);
    const endOfYear = new Date(year, 11, 31, 23, 59, 59, 999);

    // Get reservations for the year
    const reservations = await databaseService.findMany('reservation', {
      where: {
        createdAt: {
          gte: startOfYear,
          lte: endOfYear
        }
      }
    });

    // Calculate statistics
    const totalReservations = reservations.length;
    const totalRevenue = reservations.reduce((sum, r) => sum + r.totalPrice, 0);
    const totalGuests = reservations.reduce((sum, r) => sum + r.guests, 0);

    // Monthly breakdown
    const monthlyStats = {};
    for (let month = 0; month < 12; month++) {
      const monthStart = new Date(year, month, 1);
      const monthEnd = new Date(year, month + 1, 0, 23, 59, 59, 999);
      
      const monthReservations = reservations.filter(r => {
        const resDate = new Date(r.createdAt);
        return resDate >= monthStart && resDate <= monthEnd;
      });

      monthlyStats[month + 1] = {
        monthName: monthStart.toLocaleString('default', { month: 'long' }),
        reservations: monthReservations.length,
        revenue: monthReservations.reduce((sum, r) => sum + r.totalPrice, 0),
        guests: monthReservations.reduce((sum, r) => sum + r.guests, 0)
      };
    }

    // Room type performance
    const roomTypeStats = {};
    for (const reservation of reservations) {
      const room = await databaseService.findUnique('room', {
        where: { id: reservation.roomId }
      });
      if (room) {
        if (!roomTypeStats[room.roomType]) {
          roomTypeStats[room.roomType] = {
            reservations: 0,
            revenue: 0,
            guests: 0
          };
        }
        roomTypeStats[room.roomType].reservations++;
        roomTypeStats[room.roomType].revenue += reservation.totalPrice;
        roomTypeStats[room.roomType].guests += reservation.guests;
      }
    }

    res.json({
      success: true,
      data: {
        year,
        summary: {
          totalReservations,
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          totalGuests,
          averageRevenue: totalReservations > 0 ? Math.round((totalRevenue / totalReservations) * 100) / 100 : 0
        },
        monthlyStats,
        roomTypeStats
      }
    });
  } catch (error) {
    logger.error('Yearly report error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while generating yearly report'
    });
  }
});

// @desc    Get occupancy report
// @route   GET /api/reports/occupancy
// @access  Private (Staff only)
router.get('/occupancy', protect, authorize('ADMIN', 'MANAGER', 'RECEPTIONIST'), [
  query('dateFrom').optional().isISO8601(),
  query('dateTo').optional().isISO8601()
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const dateFrom = req.query.dateFrom ? new Date(req.query.dateFrom) : new Date();
    const dateTo = req.query.dateTo ? new Date(req.query.dateTo) : new Date();

    // Get all rooms
    const rooms = await databaseService.findMany('room', {
      where: { isActive: true }
    });

    // Get reservations in the date range
    const reservations = await databaseService.findMany('reservation', {
      where: {
        OR: [
          {
            AND: [
              { checkIn: { lte: dateTo } },
              { checkOut: { gte: dateFrom } }
            ]
          }
        ]
      }
    });

    // Calculate occupancy for each room
    const roomOccupancy = rooms.map(room => {
      const roomReservations = reservations.filter(r => r.roomId === room.id);
      const occupiedDays = roomReservations.reduce((days, res) => {
        const checkIn = new Date(Math.max(new Date(res.checkIn), dateFrom));
        const checkOut = new Date(Math.min(new Date(res.checkOut), dateTo));
        const diffTime = Math.abs(checkOut - checkIn);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return days + diffDays;
      }, 0);

      const totalDays = Math.ceil((dateTo - dateFrom) / (1000 * 60 * 60 * 24));
      const occupancyRate = totalDays > 0 ? (occupiedDays / totalDays) * 100 : 0;

      return {
        roomId: room.id,
        roomNumber: room.roomNumber,
        roomType: room.roomType,
        occupiedDays,
        totalDays,
        occupancyRate: Math.round(occupancyRate * 100) / 100,
        reservations: roomReservations.length
      };
    });

    // Calculate overall statistics
    const totalRooms = rooms.length;
    const totalOccupiedDays = roomOccupancy.reduce((sum, room) => sum + room.occupiedDays, 0);
    const totalPossibleDays = totalRooms * Math.ceil((dateTo - dateFrom) / (1000 * 60 * 60 * 24));
    const overallOccupancyRate = totalPossibleDays > 0 ? (totalOccupiedDays / totalPossibleDays) * 100 : 0;

    res.json({
      success: true,
      data: {
        period: {
          dateFrom: dateFrom.toISOString().split('T')[0],
          dateTo: dateTo.toISOString().split('T')[0]
        },
        summary: {
          totalRooms,
          overallOccupancyRate: Math.round(overallOccupancyRate * 100) / 100,
          totalOccupiedDays,
          totalPossibleDays
        },
        roomOccupancy
      }
    });
  } catch (error) {
    logger.error('Occupancy report error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while generating occupancy report'
    });
  }
});

module.exports = router;
