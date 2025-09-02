const express = require('express');
const puppeteer = require('puppeteer');
const ExcelJS = require('exceljs');
const { body, query, validationResult } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const databaseService = require('../services/databaseService');
const logger = require('../utils/logger');
const path = require('path');
const fs = require('fs').promises;

const router = express.Router();

// @desc    Export reservations to PDF
// @route   POST /api/export/pdf
// @access  Private (Staff only)
router.post('/pdf', protect, authorize('ADMIN', 'MANAGER', 'RECEPTIONIST'), [
  body('type').isIn(['reservations', 'rooms', 'reports']),
  body('filters').optional().isObject(),
  body('dateFrom').optional().isISO8601(),
  body('dateTo').optional().isISO8601()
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

    const { type, filters = {}, dateFrom, dateTo } = req.body;

    let data = [];
    let title = '';

    // Fetch data based on type
    switch (type) {
      case 'reservations':
        title = 'Reservations Report';
        data = await getReservationsData(filters, dateFrom, dateTo);
        break;
      case 'rooms':
        title = 'Rooms Report';
        data = await getRoomsData(filters);
        break;
      case 'reports':
        title = 'Hotel Reports';
        data = await getReportsData(filters, dateFrom, dateTo);
        break;
      default:
        return res.status(400).json({
          success: false,
          error: 'Invalid export type'
        });
    }

    // Generate PDF
    const pdfBuffer = await generatePDF(title, data, type);

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report-${Date.now()}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    logger.info(`PDF export generated: ${type} by ${req.user.email}`);

    res.send(pdfBuffer);
  } catch (error) {
    logger.error('PDF export error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while generating PDF'
    });
  }
});

// @desc    Export data to Excel
// @route   POST /api/export/excel
// @access  Private (Staff only)
router.post('/excel', protect, authorize('ADMIN', 'MANAGER', 'RECEPTIONIST'), [
  body('type').isIn(['reservations', 'rooms', 'users', 'full']),
  body('filters').optional().isObject(),
  body('dateFrom').optional().isISO8601(),
  body('dateTo').optional().isISO8601()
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

    const { type, filters = {}, dateFrom, dateTo } = req.body;

    // Create new workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Hotel Reservation System';
    workbook.created = new Date();

    // Generate Excel based on type
    switch (type) {
      case 'reservations':
        await generateReservationsExcel(workbook, filters, dateFrom, dateTo);
        break;
      case 'rooms':
        await generateRoomsExcel(workbook, filters);
        break;
      case 'users':
        await generateUsersExcel(workbook, filters);
        break;
      case 'full':
        await generateFullExcel(workbook, filters, dateFrom, dateTo);
        break;
      default:
        return res.status(400).json({
          success: false,
          error: 'Invalid export type'
        });
    }

    // Generate Excel buffer
    const buffer = await workbook.xlsx.writeBuffer();

    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${type}-export-${Date.now()}.xlsx"`);
    res.setHeader('Content-Length', buffer.length);

    logger.info(`Excel export generated: ${type} by ${req.user.email}`);

    res.send(buffer);
  } catch (error) {
    logger.error('Excel export error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error while generating Excel'
    });
  }
});

// Helper function to get reservations data
async function getReservationsData(filters, dateFrom, dateTo) {
  const where = {};

  if (dateFrom || dateTo) {
    where.checkIn = {};
    if (dateFrom) where.checkIn.gte = new Date(dateFrom);
    if (dateTo) where.checkIn.lte = new Date(dateTo);
  }

  if (filters.status) where.status = filters.status;
  if (filters.paymentStatus) where.paymentStatus = filters.paymentStatus;

  const reservations = await databaseService.findMany('reservation', {
    where,
    orderBy: { createdAt: 'desc' }
  });

  return reservations.map(reservation => ({
    'Reservation ID': reservation.reservationId,
    'Check In': new Date(reservation.checkIn).toLocaleDateString(),
    'Check Out': new Date(reservation.checkOut).toLocaleDateString(),
    'Guests': reservation.guests,
    'Total Price': `$${reservation.totalPrice}`,
    'Status': reservation.status,
    'Payment Status': reservation.paymentStatus,
    'Created At': new Date(reservation.createdAt).toLocaleDateString()
  }));
}

// Helper function to get rooms data
async function getRoomsData(filters) {
  const where = { isActive: true };

  if (filters.roomType) where.roomType = filters.roomType;
  if (filters.floor) where.floor = filters.floor;
  if (filters.isAvailable !== undefined) where.isAvailable = filters.isAvailable;

  const rooms = await databaseService.findMany('room', {
    where,
    orderBy: { roomNumber: 'asc' }
  });

  return rooms.map(room => ({
    'Room Number': room.roomNumber,
    'Type': room.roomType,
    'Floor': room.floor,
    'Capacity': room.capacity,
    'Price': `$${room.price}`,
    'Available': room.isAvailable ? 'Yes' : 'No',
    'Amenities': room.amenities.join(', ')
  }));
}

// Helper function to get reports data
async function getReportsData(filters, dateFrom, dateTo) {
  const where = {};

  if (dateFrom || dateTo) {
    where.checkIn = {};
    if (dateFrom) where.checkIn.gte = new Date(dateFrom);
    if (dateTo) where.checkIn.lte = new Date(dateTo);
  }

  const reservations = await databaseService.findMany('reservation', { where });
  const rooms = await databaseService.findMany('room', { where: { isActive: true } });

  // Calculate statistics
  const totalReservations = reservations.length;
  const totalRevenue = reservations.reduce((sum, res) => sum + res.totalPrice, 0);
  const occupancyRate = (reservations.filter(r => r.status === 'CHECKED_IN').length / rooms.length) * 100;

  return [
    { 'Metric': 'Total Reservations', 'Value': totalReservations },
    { 'Metric': 'Total Revenue', 'Value': `$${totalRevenue.toFixed(2)}` },
    { 'Metric': 'Occupancy Rate', 'Value': `${occupancyRate.toFixed(2)}%` },
    { 'Metric': 'Total Rooms', 'Value': rooms.length },
    { 'Metric': 'Available Rooms', 'Value': rooms.filter(r => r.isAvailable).length }
  ];
}

// Helper function to generate PDF
async function generatePDF(title, data, type) {
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();

  // Generate HTML content
  const html = generateHTML(title, data, type);

  await page.setContent(html, { waitUntil: 'networkidle0' });

  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: {
      top: '20mm',
      right: '20mm',
      bottom: '20mm',
      left: '20mm'
    }
  });

  await browser.close();

  return pdfBuffer;
}

// Helper function to generate HTML for PDF
function generateHTML(title, data, type) {
  const currentDate = new Date().toLocaleDateString();
  
  let tableRows = '';
  if (data.length > 0) {
    const headers = Object.keys(data[0]);
    tableRows += '<tr>' + headers.map(h => `<th>${h}</th>`).join('') + '</tr>';
    
    data.forEach(row => {
      tableRows += '<tr>' + headers.map(h => `<td>${row[h] || ''}</td>`).join('') + '</tr>';
    });
  }

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${title}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
        .header { text-align: center; margin-bottom: 30px; }
        .title { font-size: 24px; font-weight: bold; color: #333; }
        .date { font-size: 14px; color: #666; margin-top: 10px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; font-weight: bold; }
        tr:nth-child(even) { background-color: #f9f9f9; }
        .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="title">${title}</div>
        <div class="date">Generated on: ${currentDate}</div>
      </div>
      
      <table>
        ${tableRows}
      </table>
      
      <div class="footer">
        <p>Hotel Reservation System - ${currentDate}</p>
      </div>
    </body>
    </html>
  `;
}

// Helper function to generate reservations Excel
async function generateReservationsExcel(workbook, filters, dateFrom, dateTo) {
  const worksheet = workbook.addWorksheet('Reservations');
  
  const data = await getReservationsData(filters, dateFrom, dateTo);
  
  if (data.length > 0) {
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
      worksheet.addRow(headers.map(h => row[h]));
    });
    
    // Auto-fit columns
    worksheet.columns.forEach(column => {
      column.width = 15;
    });
  }
}

// Helper function to generate rooms Excel
async function generateRoomsExcel(workbook, filters) {
  const worksheet = workbook.addWorksheet('Rooms');
  
  const data = await getRoomsData(filters);
  
  if (data.length > 0) {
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
      worksheet.addRow(headers.map(h => row[h]));
    });
    
    // Auto-fit columns
    worksheet.columns.forEach(column => {
      column.width = 15;
    });
  }
}

// Helper function to generate users Excel
async function generateUsersExcel(workbook, filters) {
  const worksheet = workbook.addWorksheet('Users');
  
  const where = { isActive: true };
  if (filters.role) where.role = filters.role;
  
  const users = await databaseService.findMany('user', { where });
  
  const headers = ['Email', 'Username', 'First Name', 'Last Name', 'Phone', 'Role', 'Created At'];
  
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
  users.forEach(user => {
    worksheet.addRow([
      user.email,
      user.username,
      user.firstName,
      user.lastName,
      user.phone || '',
      user.role,
      new Date(user.createdAt).toLocaleDateString()
    ]);
  });
  
  // Auto-fit columns
  worksheet.columns.forEach(column => {
    column.width = 15;
  });
}

// Helper function to generate full Excel with multiple sheets
async function generateFullExcel(workbook, filters, dateFrom, dateTo) {
  // Add summary sheet
  const summarySheet = workbook.addWorksheet('Summary');
  const reportsData = await getReportsData(filters, dateFrom, dateTo);
  
  summarySheet.addRow(['Hotel Report Summary']);
  summarySheet.addRow(['Generated on:', new Date().toLocaleDateString()]);
  summarySheet.addRow([]);
  
  reportsData.forEach(row => {
    summarySheet.addRow([row.Metric, row.Value]);
  });
  
  // Add other sheets
  await generateReservationsExcel(workbook, filters, dateFrom, dateTo);
  await generateRoomsExcel(workbook, filters);
  await generateUsersExcel(workbook, filters);
}

module.exports = router;
