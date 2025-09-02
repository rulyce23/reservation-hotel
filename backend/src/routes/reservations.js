const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const databaseService = require('../services/databaseService');
const logger = require('../utils/logger');

const router = express.Router();

// Generate unique reservation ID
const generateReservationId = () => {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 5);
  return `RES-${timestamp}-${random}`.toUpperCase();
};

// @desc    Get all reservations with filtering and pagination
// @route   GET /api/reservations
// @access  Private
router.get('/', protect, [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW']),
  query('paymentStatus').optional().isIn(['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIAL']),
  query('userId').optional().isString(),
  query('roomId').optional().isString(),
  query('checkInFrom').optional().isISO8601(),
  query('checkInTo').optional().isISO8601(),
  query('sortBy').optional().isIn(['checkIn', 'checkOut', 'createdAt', 'totalPrice']),
  query('sortOrder').optional().isIn(['asc', 'desc'])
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

    const {
      page = 1,
      limit = 10,
      status,
      paymentStatus,
      userId,
      roomId,
      checkInFrom,
      checkInTo,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build where conditions
    const where = {};

    // Non-admin users can only see their own reservations
    if (req.user.role === 'GUEST') {
      where.userId = req.user.id;
    } else if (userId) {
      where.userId = userId;
    }

    if (status) where.status = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (roomId) where.roomId = roomId;

    if (checkInFrom || checkInTo) {
      where.checkIn = {};
      if (checkInFrom) where.checkIn.gte = new Date(checkInFrom);
      if (checkInTo) where.checkIn.lte = new Date(checkInTo);
    }

    // Build orderBy
    const orderBy = {};
    orderBy[sortBy] = sortOrder;

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Get reservations with pagination
    const reservations = await databaseService.findMany('reservation', {
      where,
      orderBy,
      skip,
      take
    });

    // Get total count for pagination
    const total = await databaseService.count('reservation', { where });

    // Calculate pagination info
    const totalPages = Math.ceil(total / parseInt(limit));
    const hasNextPage = parseInt(page) < totalPages;
    const hasPrevPage = parseInt(page) > 1;

    logger.info(`Reservations fetched: ${reservations.length} of ${total}`);

    res.json({
      success: true,
      data: reservations,
      pagination: {
        currentPage: parseInt(page),
        totalPages,
        totalItems: total,
        itemsPerPage: parseInt(limit),
        hasNextPage,
        hasPrevPage
      }
    });
  } catch (error) {
    logger.error('Get reservations error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching reservations'
    });
  }
});

// @desc    Get single reservation
// @route   GET /api/reservations/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const reservation = await databaseService.findUnique('reservation', {
      where: { id: req.params.id }
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        error: 'Reservation not found'
      });
    }

    // Check if user can access this reservation
    if (req.user.role === 'GUEST' && reservation.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: reservation
    });
  } catch (error) {
    logger.error('Get reservation error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching reservation'
    });
  }
});

// @desc    Create new reservation
// @route   POST /api/reservations
// @access  Private
router.post('/', protect, [
  body('roomId').notEmpty(),
  body('checkIn').isISO8601(),
  body('checkOut').isISO8601(),
  body('guests').isInt({ min: 1 }),
  body('specialRequests').optional().trim()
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

    const { roomId, checkIn, checkOut, guests, specialRequests } = req.body;

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    // Validate dates
    if (checkInDate >= checkOutDate) {
      return res.status(400).json({
        success: false,
        error: 'Check-out date must be after check-in date'
      });
    }

    if (checkInDate < new Date()) {
      return res.status(400).json({
        success: false,
        error: 'Check-in date cannot be in the past'
      });
    }

    // Check if room exists and is active
    const room = await databaseService.findUnique('room', {
      where: { id: roomId }
    });

    if (!room || !room.isActive) {
      return res.status(404).json({
        success: false,
        error: 'Room not found'
      });
    }

    // Check if room is available
    if (!room.isAvailable) {
      return res.status(400).json({
        success: false,
        error: 'Room is not available'
      });
    }

    // Check if room capacity is sufficient
    if (guests > room.capacity) {
      return res.status(400).json({
        success: false,
        error: `Room capacity is ${room.capacity} guests`
      });
    }

    // Check for conflicting reservations
    const conflictingReservations = await databaseService.findMany('reservation', {
      where: {
        roomId,
        status: {
          in: ['CONFIRMED', 'CHECKED_IN']
        },
        OR: [
          {
            AND: [
              { checkIn: { lte: checkInDate } },
              { checkOut: { gt: checkInDate } }
            ]
          },
          {
            AND: [
              { checkIn: { lt: checkOutDate } },
              { checkOut: { gte: checkOutDate } }
            ]
          },
          {
            AND: [
              { checkIn: { gte: checkInDate } },
              { checkOut: { lte: checkOutDate } }
            ]
          }
        ]
      }
    });

    if (conflictingReservations.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Room is not available for the selected dates'
      });
    }

    // Calculate total price
    const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
    const totalPrice = room.price * nights;

    // Create reservation
    const reservation = await databaseService.create('reservation', {
      reservationId: generateReservationId(),
      userId: req.user.id,
      roomId,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      guests,
      totalPrice,
      specialRequests
    });

    logger.info(`New reservation created: ${reservation.reservationId} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: reservation,
      message: 'Reservation created successfully'
    });
  } catch (error) {
    logger.error('Create reservation error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while creating reservation'
    });
  }
});

// @desc    Update reservation
// @route   PUT /api/reservations/:id
// @access  Private
router.put('/:id', protect, [
  body('checkIn').optional().isISO8601(),
  body('checkOut').optional().isISO8601(),
  body('guests').optional().isInt({ min: 1 }),
  body('status').optional().isIn(['PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW']),
  body('paymentStatus').optional().isIn(['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIAL']),
  body('specialRequests').optional().trim(),
  body('notes').optional().trim()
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

    const reservationId = req.params.id;
    const updateData = req.body;

    // Check if reservation exists
    const existingReservation = await databaseService.findUnique('reservation', {
      where: { id: reservationId }
    });

    if (!existingReservation) {
      return res.status(404).json({
        success: false,
        error: 'Reservation not found'
      });
    }

    // Check if user can update this reservation
    if (req.user.role === 'GUEST' && existingReservation.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Guests can only update certain fields
    if (req.user.role === 'GUEST') {
      const allowedFields = ['specialRequests'];
      const filteredData = {};
      Object.keys(updateData).forEach(key => {
        if (allowedFields.includes(key)) {
          filteredData[key] = updateData[key];
        }
      });
      updateData = filteredData;
    }

    // If dates are being updated, recalculate price
    if (updateData.checkIn || updateData.checkOut) {
      const checkInDate = updateData.checkIn ? new Date(updateData.checkIn) : existingReservation.checkIn;
      const checkOutDate = updateData.checkOut ? new Date(updateData.checkOut) : existingReservation.checkOut;

      if (checkInDate >= checkOutDate) {
        return res.status(400).json({
          success: false,
          error: 'Check-out date must be after check-in date'
        });
      }

      // Get room details
      const room = await databaseService.findUnique('room', {
        where: { id: existingReservation.roomId }
      });

      const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
      updateData.totalPrice = room.price * nights;
    }

    // Update reservation
    const reservation = await databaseService.update('reservation', {
      where: { id: reservationId },
      data: updateData
    });

    logger.info(`Reservation updated: ${reservation.reservationId} by ${req.user.email}`);

    res.json({
      success: true,
      data: reservation,
      message: 'Reservation updated successfully'
    });
  } catch (error) {
    logger.error('Update reservation error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while updating reservation'
    });
  }
});

// @desc    Cancel reservation
// @route   DELETE /api/reservations/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const reservationId = req.params.id;

    // Check if reservation exists
    const reservation = await databaseService.findUnique('reservation', {
      where: { id: reservationId }
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        error: 'Reservation not found'
      });
    }

    // Check if user can cancel this reservation
    if (req.user.role === 'GUEST' && reservation.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Check if reservation can be cancelled
    if (['CHECKED_OUT', 'CANCELLED'].includes(reservation.status)) {
      return res.status(400).json({
        success: false,
        error: 'Reservation cannot be cancelled'
      });
    }

    // Update reservation status to cancelled
    const updatedReservation = await databaseService.update('reservation', {
      where: { id: reservationId },
      data: { 
        status: 'CANCELLED',
        paymentStatus: 'REFUNDED'
      }
    });

    logger.info(`Reservation cancelled: ${reservation.reservationId} by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedReservation,
      message: 'Reservation cancelled successfully'
    });
  } catch (error) {
    logger.error('Cancel reservation error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while cancelling reservation'
    });
  }
});

// @desc    Check in guest
// @route   PUT /api/reservations/:id/checkin
// @access  Private (Staff only)
router.put('/:id/checkin', protect, authorize('ADMIN', 'MANAGER', 'RECEPTIONIST'), async (req, res) => {
  try {
    const reservationId = req.params.id;

    // Check if reservation exists
    const reservation = await databaseService.findUnique('reservation', {
      where: { id: reservationId }
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        error: 'Reservation not found'
      });
    }

    if (reservation.status !== 'CONFIRMED') {
      return res.status(400).json({
        success: false,
        error: 'Reservation must be confirmed before check-in'
      });
    }

    // Update reservation status
    const updatedReservation = await databaseService.update('reservation', {
      where: { id: reservationId },
      data: { status: 'CHECKED_IN' }
    });

    logger.info(`Guest checked in: ${reservation.reservationId} by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedReservation,
      message: 'Guest checked in successfully'
    });
  } catch (error) {
    logger.error('Check-in error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during check-in'
    });
  }
});

// @desc    Check out guest
// @route   PUT /api/reservations/:id/checkout
// @access  Private (Staff only)
router.put('/:id/checkout', protect, authorize('ADMIN', 'MANAGER', 'RECEPTIONIST'), async (req, res) => {
  try {
    const reservationId = req.params.id;

    // Check if reservation exists
    const reservation = await databaseService.findUnique('reservation', {
      where: { id: reservationId }
    });

    if (!reservation) {
      return res.status(404).json({
        success: false,
        error: 'Reservation not found'
      });
    }

    if (reservation.status !== 'CHECKED_IN') {
      return res.status(400).json({
        success: false,
        error: 'Guest must be checked in before check-out'
      });
    }

    // Update reservation status
    const updatedReservation = await databaseService.update('reservation', {
      where: { id: reservationId },
      data: { status: 'CHECKED_OUT' }
    });

    logger.info(`Guest checked out: ${reservation.reservationId} by ${req.user.email}`);

    res.json({
      success: true,
      data: updatedReservation,
      message: 'Guest checked out successfully'
    });
  } catch (error) {
    logger.error('Check-out error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during check-out'
    });
  }
});

module.exports = router;
