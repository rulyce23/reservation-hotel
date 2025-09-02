const express = require('express');
const { body, query, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const databaseService = require('../services/databaseService');
const logger = require('../utils/logger');
const path = require('path');
const fs = require('fs').promises;
const ExcelJS = require('exceljs');

const router = express.Router();

// @desc    Create SQL backup
// @route   POST /api/backup/sql
// @access  Private (Admin only)
router.post('/sql', protect, authorize('ADMIN'), async (req, res) => {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = await databaseService.createBackup('sql');
    
    // Record backup in database
    await databaseService.create('backup', {
      filename: `backup-${timestamp}.sql`,
      type: 'SQL',
      size: (await fs.stat(backupFile)).size,
      description: 'Full SQL database backup'
    });

    logger.info(`SQL backup created: backup-${timestamp}.sql by ${req.user.email}`);

    res.json({
      success: true,
      data: {
        filename: `backup-${timestamp}.sql`,
        size: (await fs.stat(backupFile)).size,
        createdAt: new Date().toISOString()
      },
      message: 'SQL backup created successfully'
    });
  } catch (error) {
    logger.error('SQL backup error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while creating SQL backup'
    });
  }
});

// @desc    Create Excel backup
// @route   POST /api/backup/excel
// @access  Private (Admin only)
router.post('/excel', protect, authorize('ADMIN'), async (req, res) => {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = await createExcelBackup(timestamp);
    
    // Record backup in database
    await databaseService.create('backup', {
      filename: `backup-${timestamp}.xlsx`,
      type: 'EXCEL',
      size: (await fs.stat(backupFile)).size,
      description: 'Full Excel data backup'
    });

    logger.info(`Excel backup created: backup-${timestamp}.xlsx by ${req.user.email}`);

    res.json({
      success: true,
      data: {
        filename: `backup-${timestamp}.xlsx`,
        size: (await fs.stat(backupFile)).size,
        createdAt: new Date().toISOString()
      },
      message: 'Excel backup created successfully'
    });
  } catch (error) {
    logger.error('Excel backup error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while creating Excel backup'
    });
  }
});

// @desc    Create JSON backup
// @route   POST /api/backup/json
// @access  Private (Admin only)
router.post('/json', protect, authorize('ADMIN'), async (req, res) => {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = await databaseService.createBackup('json');
    
    // Record backup in database
    await databaseService.create('backup', {
      filename: `backup-${timestamp}.json`,
      type: 'JSON',
      size: (await fs.stat(backupFile)).size,
      description: 'Full JSON data backup'
    });

    logger.info(`JSON backup created: backup-${timestamp}.json by ${req.user.email}`);

    res.json({
      success: true,
      data: {
        filename: `backup-${timestamp}.json`,
        size: (await fs.stat(backupFile)).size,
        createdAt: new Date().toISOString()
      },
      message: 'JSON backup created successfully'
    });
  } catch (error) {
    logger.error('JSON backup error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while creating JSON backup'
    });
  }
});

// @desc    List all backups
// @route   GET /api/backup/list
// @access  Private (Staff only)
router.get('/list', protect, authorize('ADMIN', 'MANAGER'), [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('type').optional().isIn(['SQL', 'EXCEL', 'JSON', 'FULL'])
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
      type
    } = req.query;

    // Build where conditions
    const where = {};
    if (type) where.type = type;

    // Build orderBy
    const orderBy = { createdAt: 'desc' };

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Get backups with pagination
    const backups = await databaseService.findMany('backup', {
      where,
      orderBy,
      skip,
      take
    });

    // Get total count for pagination
    const total = await databaseService.count('backup', { where });

    // Calculate pagination info
    const totalPages = Math.ceil(total / parseInt(limit));
    const hasNextPage = parseInt(page) < totalPages;
    const hasPrevPage = parseInt(page) > 1;

    // Format backup data
    const formattedBackups = backups.map(backup => ({
      ...backup,
      sizeFormatted: formatFileSize(backup.size),
      downloadUrl: `/api/backup/download/${backup.filename}`
    }));

    logger.info(`Backups listed: ${backups.length} of ${total}`);

    res.json({
      success: true,
      data: formattedBackups,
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
    logger.error('List backups error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while listing backups'
    });
  }
});

// @desc    Download backup file
// @route   GET /api/backup/download/:filename
// @access  Private (Staff only)
router.get('/download/:filename', protect, authorize('ADMIN', 'MANAGER'), async (req, res) => {
  try {
    const filename = req.params.filename;
    
    // Check if backup exists in database
    const backup = await databaseService.findUnique('backup', {
      where: { filename }
    });

    if (!backup) {
      return res.status(404).json({
        success: false,
        error: 'Backup file not found'
      });
    }

    // Construct file path
    const backupDir = path.join(__dirname, '../../backups');
    const filePath = path.join(backupDir, filename);

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch (error) {
      return res.status(404).json({
        success: false,
        error: 'Backup file not found on disk'
      });
    }

    // Set appropriate content type
    let contentType = 'application/octet-stream';
    if (filename.endsWith('.json')) {
      contentType = 'application/json';
    } else if (filename.endsWith('.xlsx')) {
      contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    } else if (filename.endsWith('.sql')) {
      contentType = 'application/sql';
    }

    // Set response headers
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // Stream file to response
    const fileStream = require('fs').createReadStream(filePath);
    fileStream.pipe(res);

    logger.info(`Backup downloaded: ${filename} by ${req.user.email}`);
  } catch (error) {
    logger.error('Download backup error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while downloading backup'
    });
  }
});

// @desc    Restore from backup
// @route   POST /api/backup/restore
// @access  Private (Admin only)
router.post('/restore', protect, authorize('ADMIN'), [
  body('filename').notEmpty().trim(),
  body('confirm').equals('true')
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

    const { filename } = req.body;

    // Check if backup exists
    const backup = await databaseService.findUnique('backup', {
      where: { filename }
    });

    if (!backup) {
      return res.status(404).json({
        success: false,
        error: 'Backup file not found'
      });
    }

    // Construct file path
    const backupDir = path.join(__dirname, '../../backups');
    const filePath = path.join(backupDir, filename);

    // Check if file exists
    try {
      await fs.access(filePath);
    } catch (error) {
      return res.status(404).json({
        success: false,
        error: 'Backup file not found on disk'
      });
    }

    // Restore from backup
    await databaseService.restoreFromBackup(filePath);

    logger.info(`Database restored from backup: ${filename} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Database restored successfully from backup'
    });
  } catch (error) {
    logger.error('Restore backup error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while restoring backup'
    });
  }
});

// @desc    Delete backup
// @route   DELETE /api/backup/:filename
// @access  Private (Admin only)
router.delete('/:filename', protect, authorize('ADMIN'), async (req, res) => {
  try {
    const filename = req.params.filename;

    // Check if backup exists
    const backup = await databaseService.findUnique('backup', {
      where: { filename }
    });

    if (!backup) {
      return res.status(404).json({
        success: false,
        error: 'Backup file not found'
      });
    }

    // Delete file from disk
    const backupDir = path.join(__dirname, '../../backups');
    const filePath = path.join(backupDir, filename);

    try {
      await fs.unlink(filePath);
    } catch (error) {
      logger.warn(`Backup file not found on disk: ${filename}`);
    }

    // Delete backup record from database
    await databaseService.delete('backup', {
      where: { filename }
    });

    logger.info(`Backup deleted: ${filename} by ${req.user.email}`);

    res.json({
      success: true,
      message: 'Backup deleted successfully'
    });
  } catch (error) {
    logger.error('Delete backup error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while deleting backup'
    });
  }
});

// @desc    Get backup statistics
// @route   GET /api/backup/stats
// @access  Private (Staff only)
router.get('/stats', protect, authorize('ADMIN', 'MANAGER'), async (req, res) => {
  try {
    const totalBackups = await databaseService.count('backup');
    
    const backupsByType = await databaseService.findMany('backup', {
      select: { type: true }
    });

    const typeStats = backupsByType.reduce((acc, backup) => {
      acc[backup.type] = (acc[backup.type] || 0) + 1;
      return acc;
    }, {});

    // Calculate total backup size
    const allBackups = await databaseService.findMany('backup', {
      select: { size: true }
    });

    const totalSize = allBackups.reduce((sum, backup) => sum + backup.size, 0);

    // Get recent backups (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentBackups = await databaseService.count('backup', {
      where: {
        createdAt: {
          gte: sevenDaysAgo
        }
      }
    });

    res.json({
      success: true,
      data: {
        totalBackups,
        totalSize: formatFileSize(totalSize),
        typeStats,
        recentBackups,
        lastBackup: allBackups.length > 0 ? allBackups[0].createdAt : null
      }
    });
  } catch (error) {
    logger.error('Backup stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while getting backup statistics'
    });
  }
});

// Helper function to create Excel backup
async function createExcelBackup(timestamp) {
  const backupDir = path.join(__dirname, '../../backups');
  await fs.mkdir(backupDir, { recursive: true });
  
  const backupFile = path.join(backupDir, `backup-${timestamp}.xlsx`);
  
  // Create new workbook
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Hotel Reservation System';
  workbook.created = new Date();

  // Get all data
  const models = ['users', 'rooms', 'reservations', 'payments', 'reviews', 'backups', 'settings'];
  
  for (const model of models) {
    try {
      const data = await databaseService.findMany(model);
      
      if (data.length > 0) {
        const worksheet = workbook.addWorksheet(model);
        
        // Get headers from first record
        const headers = Object.keys(data[0]);
        
        // Add headers
        worksheet.addRow(headers);
        
        // Style headers
        const headerRow = worksheet.getRow(1);
        headerRow.font = { bold: true };
        headerRow.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE0E0E0' }
        };
        
        // Add data
        data.forEach(row => {
          worksheet.addRow(headers.map(h => {
            const value = row[h];
            if (value instanceof Date) {
              return value.toISOString();
            }
            if (typeof value === 'object' && value !== null) {
              return JSON.stringify(value);
            }
            return value;
          }));
        });
        
        // Auto-fit columns
        worksheet.columns.forEach(column => {
          column.width = 15;
        });
      }
    } catch (error) {
      logger.warn(`Error creating Excel sheet for ${model}:`, error);
    }
  }
  
  await workbook.xlsx.writeFile(backupFile);
  return backupFile;
}

// Helper function to format file size
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

module.exports = router;
