const express = require('express');
const bcrypt = require('bcryptjs');
const { body, query, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const databaseService = require('../services/databaseService');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Get all users with filtering and pagination
// @route   GET /api/users
// @access  Private (Staff only)
router.get('/', protect, authorize('ADMIN', 'MANAGER'), [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('role').optional().isIn(['ADMIN', 'MANAGER', 'RECEPTIONIST', 'GUEST']),
  query('isActive').optional().isBoolean(),
  query('search').optional().trim(),
  query('sortBy').optional().isIn(['email', 'username', 'firstName', 'lastName', 'createdAt']),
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
      role,
      isActive,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build where conditions
    const where = {};

    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive === 'true';

    // Build orderBy
    const orderBy = {};
    orderBy[sortBy] = sortOrder;

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Get users with pagination
    let users = await databaseService.findMany('user', {
      where,
      orderBy,
      skip,
      take
    });

    // Apply search filter if provided
    if (search) {
      const searchLower = search.toLowerCase();
      users = users.filter(user => 
        user.email.toLowerCase().includes(searchLower) ||
        user.username.toLowerCase().includes(searchLower) ||
        user.firstName.toLowerCase().includes(searchLower) ||
        user.lastName.toLowerCase().includes(searchLower)
      );
    }

    // Remove passwords from response
    users = users.map(user => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });

    // Get total count for pagination
    const total = await databaseService.count('user', { where });

    // Calculate pagination info
    const totalPages = Math.ceil(total / parseInt(limit));
    const hasNextPage = parseInt(page) < totalPages;
    const hasPrevPage = parseInt(page) > 1;

    logger.info(`Users fetched: ${users.length} of ${total}`);

    res.json({
      success: true,
      data: users,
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
    logger.error('Get users error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching users'
    });
  }
});

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const userId = req.params.id;

    // Check if user can access this user data
    if (req.user.role === 'GUEST' && req.user.id !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    const user = await databaseService.findUnique('user', {
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    res.json({
      success: true,
      data: userWithoutPassword
    });
  } catch (error) {
    logger.error('Get user error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while fetching user'
    });
  }
});

// @desc    Create new user
// @route   POST /api/users
// @access  Private (Admin only)
router.post('/', protect, authorize('ADMIN'), [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('firstName').notEmpty().trim(),
  body('lastName').notEmpty().trim(),
  body('username').isLength({ min: 3 }).trim(),
  body('role').isIn(['ADMIN', 'MANAGER', 'RECEPTIONIST', 'GUEST']),
  body('phone').optional().isMobilePhone()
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

    const { email, password, firstName, lastName, username, role, phone } = req.body;

    // Check if user already exists
    const existingUser = await databaseService.findUnique('user', {
      where: {
        OR: [
          { email },
          { username }
        ]
      }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User already exists with this email or username'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_ROUNDS) || 12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await databaseService.create('user', {
      email,
      password: hashedPassword,
      firstName,
      lastName,
      username,
      role,
      phone: phone || null
    });

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    logger.info(`New user created: ${user.email} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      data: userWithoutPassword,
      message: 'User created successfully'
    });
  } catch (error) {
    logger.error('Create user error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while creating user'
    });
  }
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private
router.put('/:id', protect, [
  body('firstName').optional().notEmpty().trim(),
  body('lastName').optional().notEmpty().trim(),
  body('phone').optional().isMobilePhone(),
  body('role').optional().isIn(['ADMIN', 'MANAGER', 'RECEPTIONIST', 'GUEST']),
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

    const userId = req.params.id;
    const updateData = req.body;

    // Check if user exists
    const existingUser = await databaseService.findUnique('user', {
      where: { id: userId }
    });

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Check permissions
    if (req.user.role === 'GUEST' && req.user.id !== userId) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    // Only admins can change roles and active status
    if (req.user.role !== 'ADMIN') {
      delete updateData.role;
      delete updateData.isActive;
    }

    // Update user
    const user = await databaseService.update('user', {
      where: { id: userId },
      data: updateData
    });

    // Remove password from response
    const { password, ...userWithoutPassword } = user;

    logger.info(`User updated: ${user.email} by ${req.user.email}`);

    res.json({
      success: true,
      data: userWithoutPassword,
      message: 'User updated successfully'
    });
  } catch (error) {
    logger.error('Update user error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while updating user'
    });
  }
});

// @desc    Delete user (soft delete)
// @route   DELETE /api/users/:id
// @access  Private (Admin only)
router.delete('/:id', protect, authorize('ADMIN'), async (req, res) => {
  try {
    const userId = req.params.id;

    // Check if user exists
    const user = await databaseService.findUnique('user', {
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Prevent self-deletion
    if (req.user.id === userId) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete your own account'
      });
    }

    // Check if user has active reservations
    const activeReservations = await databaseService.findMany('reservation', {
      where: {
        userId,
        status: {
          in: ['PENDING', 'CONFIRMED', 'CHECKED_IN']
        }
      }
    });

    if (activeReservations.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete user with active reservations'
      });
    }

    // Soft delete by setting isActive to false
    await databaseService.update('user', {
      where: { id: userId },
      data: { isActive: false }
    });

    logger.info(`User deleted: ${user.email} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    logger.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while deleting user'
    });
  }
});

// @desc    Get user statistics
// @route   GET /api/users/stats
// @access  Private (Staff only)
router.get('/stats', protect, authorize('ADMIN', 'MANAGER'), async (req, res) => {
  try {
    const totalUsers = await databaseService.count('user');
    const activeUsers = await databaseService.count('user', { where: { isActive: true } });
    
    const usersByRole = await databaseService.findMany('user', {
      select: { role: true }
    });

    const roleStats = usersByRole.reduce((acc, user) => {
      acc[user.role] = (acc[user.role] || 0) + 1;
      return acc;
    }, {});

    // Get recent users (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentUsers = await databaseService.count('user', {
      where: {
        createdAt: {
          gte: thirtyDaysAgo
        }
      }
    });

    res.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        roleStats,
        recentUsers
      }
    });
  } catch (error) {
    logger.error('User stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while getting user statistics'
    });
  }
});

// @desc    Reset user password
// @route   PUT /api/users/:id/reset-password
// @access  Private (Admin only)
router.put('/:id/reset-password', protect, authorize('ADMIN'), [
  body('newPassword').isLength({ min: 6 })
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

    const userId = req.params.id;
    const { newPassword } = req.body;

    // Check if user exists
    const user = await databaseService.findUnique('user', {
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(parseInt(process.env.BCRYPT_ROUNDS) || 12);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    await databaseService.update('user', {
      where: { id: userId },
      data: { password: hashedPassword }
    });

    logger.info(`Password reset for user: ${user.email} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Password reset successfully'
    });
  } catch (error) {
    logger.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while resetting password'
    });
  }
});

module.exports = router;
