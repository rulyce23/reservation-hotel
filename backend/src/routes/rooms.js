const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const databaseService = require('../services/databaseService');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Get all rooms with filtering and pagination
// @route   GET /api/rooms
// @access  Public
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('roomType').optional().isIn(['SINGLE', 'DOUBLE', 'TWIN', 'SUITE', 'DELUXE', 'PRESIDENTIAL']),
  query('minPrice').optional().isFloat({ min: 0 }),
  query('maxPrice').optional().isFloat({ min: 0 }),
  query('minCapacity').optional().isInt({ min: 1 }),
  query('floor').optional().isInt({ min: 1 }),
  query('available').optional().isBoolean(),
  query('sortBy').optional().isIn(['price', 'capacity', 'roomNumber', 'createdAt']),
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
      roomType,
      minPrice,
      maxPrice,
      minCapacity,
      floor,
      available,
      sortBy = 'roomNumber',
      sortOrder = 'asc'
    } = req.query;

    // Build where conditions
    const where = {
      isActive: true
    };

    if (roomType) where.roomType = roomType;
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }
    if (minCapacity) where.capacity = { gte: parseInt(minCapacity) };
    if (floor) where.floor = parseInt(floor);
    if (available !== undefined) where.isAvailable = available === 'true';

    // Build orderBy
    const orderBy = {};
    orderBy[sortBy] = sortOrder;

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Get rooms with pagination
    const rooms = await databaseService.findMany('room', {
      where,
      orderBy,
      skip,
      take
    });

    // Get total count for pagination
    const total = await databaseService.count('room', { where });

    // Calculate pagination info
    const totalPages = Math.ceil(total / parseInt(limit));
    const hasNextPage = parseInt(page) < totalPages;
    const hasPrevPage = parseInt(page) > 1;

    logger.info(`Rooms fetched: ${rooms.length} of ${total}`);

    res.json({
      success: true,
      data: rooms,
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
    logger.error('Get rooms error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching rooms'
    });
  }
});

// @desc    Get single room
// @route   GET /api/rooms/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const room = await databaseService.findUnique('room', {
      where: { id: req.params.id }
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        error: 'Room not found'
      });
    }

    if (!room.isActive) {
      return res.status(404).json({
        success: false,
        error: 'Room not found'
      });
    }

    res.json({
      success: true,
      data: room
    });
  } catch (error) {
    logger.error('Get room error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching room'
    });
  }
});

// @desc    Create new room
// @route   POST /api/rooms
// @access  Private (Admin/Manager only)
router.post('/', protect, authorize('ADMIN', 'MANAGER'), [
  body('roomNumber').notEmpty().trim(),
  body('roomType').isIn(['SINGLE', 'DOUBLE', 'TWIN', 'SUITE', 'DELUXE', 'PRESIDENTIAL']),
  body('floor').isInt({ min: 1 }),
  body('capacity').isInt({ min: 1 }),
  body('price').isFloat({ min: 0 }),
  body('description').optional().trim(),
  body('amenities').optional().isArray(),
  body('images').optional().isArray()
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
      roomNumber,
      roomType,
      floor,
      capacity,
      price,
      description,
      amenities = [],
      images = []
    } = req.body;

    // Check if room number already exists
    const existingRoom = await databaseService.findUnique('room', {
      where: { roomNumber }
    });

    if (existingRoom) {
      return res.status(400).json({
        success: false,
        error: 'Room number already exists'
      });
    }

    // Create room
    const room = await databaseService.create('room', {
      roomNumber,
      roomType,
      floor,
      capacity,
      price,
      description,
      amenities,
      images
    });

    logger.info(`New room created: ${room.roomNumber} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: room,
      message: 'Room created successfully'
    });
  } catch (error) {
    logger.error('Create room error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while creating room'
    });
  }
});

// @desc    Update room
// @route   PUT /api/rooms/:id
// @access  Private (Admin/Manager only)
router.put('/:id', protect, authorize('ADMIN', 'MANAGER'), [
  body('roomNumber').optional().notEmpty().trim(),
  body('roomType').optional().isIn(['SINGLE', 'DOUBLE', 'TWIN', 'SUITE', 'DELUXE', 'PRESIDENTIAL']),
  body('floor').optional().isInt({ min: 1 }),
  body('capacity').optional().isInt({ min: 1 }),
  body('price').optional().isFloat({ min: 0 }),
  body('description').optional().trim(),
  body('amenities').optional().isArray(),
  body('images').optional().isArray(),
  body('isAvailable').optional().isBoolean(),
  body('isActive').optional().isBoolean()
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

    const roomId = req.params.id;
    const updateData = req.body;

    // Check if room exists
    const existingRoom = await databaseService.findUnique('room', {
      where: { id: roomId }
    });

    if (!existingRoom) {
      return res.status(404).json({
        success: false,
        error: 'Room not found'
      });
    }

    // Check if room number is being changed and if it already exists
    if (updateData.roomNumber && updateData.roomNumber !== existingRoom.roomNumber) {
      const roomWithSameNumber = await databaseService.findUnique('room', {
        where: { roomNumber: updateData.roomNumber }
      });

      if (roomWithSameNumber) {
        return res.status(400).json({
          success: false,
          error: 'Room number already exists'
        });
      }
    }

    // Update room
    const room = await databaseService.update('room', {
      where: { id: roomId },
      data: updateData
    });

    logger.info(`Room updated: ${room.roomNumber} by ${req.user.email}`);

    res.json({
      success: true,
      data: room,
      message: 'Room updated successfully'
    });
  } catch (error) {
    logger.error('Update room error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while updating room'
    });
  }
});

// @desc    Delete room
// @route   DELETE /api/rooms/:id
// @access  Private (Admin only)
router.delete('/:id', protect, authorize('ADMIN'), async (req, res) => {
  try {
    const roomId = req.params.id;

    // Check if room exists
    const room = await databaseService.findUnique('room', {
      where: { id: roomId }
    });

    if (!room) {
      return res.status(404).json({
        success: false,
        error: 'Room not found'
      });
    }

    // Check if room has active reservations
    const activeReservations = await databaseService.findMany('reservation', {
      where: {
        roomId,
        status: {
          in: ['PENDING', 'CONFIRMED', 'CHECKED_IN']
        }
      }
    });

    if (activeReservations.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete room with active reservations'
      });
    }

    // Soft delete by setting isActive to false
    await databaseService.update('room', {
      where: { id: roomId },
      data: { isActive: false }
    });

    logger.info(`Room deleted: ${room.roomNumber} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Room deleted successfully'
    });
  } catch (error) {
    logger.error('Delete room error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while deleting room'
    });
  }
});

// @desc    Get room availability
// @route   GET /api/rooms/:id/availability
// @access  Public
router.get('/:id/availability', [
  query('checkIn').isISO8601(),
  query('checkOut').isISO8601()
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

    const roomId = req.params.id;
    const { checkIn, checkOut } = req.query;

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    if (checkInDate >= checkOutDate) {
      return res.status(400).json({
        success: false,
        error: 'Check-out date must be after check-in date'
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

    const isAvailable = conflictingReservations.length === 0;

    res.json({
      success: true,
      data: {
        roomId,
        isAvailable,
        conflictingReservations: conflictingReservations.length,
        checkIn,
        checkOut
      }
    });
  } catch (error) {
    logger.error('Check room availability error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while checking availability'
    });
  }
});

module.exports = router;
