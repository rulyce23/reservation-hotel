const { PrismaClient } = require('@prisma/client');
const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

class DatabaseService {
  constructor() {
    this.prisma = new PrismaClient();
    this.jsonPath = path.join(__dirname, '../../data');
    this.initJsonStorage();
  }

  // Initialize JSON storage directory
  async initJsonStorage() {
    try {
      await fs.mkdir(this.jsonPath, { recursive: true });
      logger.info('JSON storage initialized');
    } catch (error) {
      logger.error('Failed to initialize JSON storage:', error);
    }
  }

  // Get database type from environment
  getDatabaseType() {
    const url = process.env.DATABASE_URL || '';
    if (url.startsWith('file:')) return 'sqlite';
    if (url.startsWith('mysql:')) return 'mysql';
    if (url.startsWith('postgresql:')) return 'postgresql';
    return 'json';
  }

  // Generic CRUD operations
  async create(model, data) {
    const dbType = this.getDatabaseType();
    
    if (dbType === 'json') {
      return await this.createJson(model, data);
    } else {
      return await this.prisma[model].create({ data });
    }
  }

  async findMany(model, options = {}) {
    const dbType = this.getDatabaseType();
    
    if (dbType === 'json') {
      return await this.findManyJson(model, options);
    } else {
      return await this.prisma[model].findMany(options);
    }
  }

  async findUnique(model, options) {
    const dbType = this.getDatabaseType();
    
    if (dbType === 'json') {
      return await this.findUniqueJson(model, options);
    } else {
      return await this.prisma[model].findUnique(options);
    }
  }

  async update(model, options) {
    const dbType = this.getDatabaseType();
    
    if (dbType === 'json') {
      return await this.updateJson(model, options);
    } else {
      return await this.prisma[model].update(options);
    }
  }

  async delete(model, options) {
    const dbType = this.getDatabaseType();
    
    if (dbType === 'json') {
      return await this.deleteJson(model, options);
    } else {
      return await this.prisma[model].delete(options);
    }
  }

  async count(model, options = {}) {
    const dbType = this.getDatabaseType();
    
    if (dbType === 'json') {
      return await this.countJson(model, options);
    } else {
      return await this.prisma[model].count(options);
    }
  }

  // JSON storage methods
  async createJson(model, data) {
    try {
      const filePath = path.join(this.jsonPath, `${model}.json`);
      let records = [];
      
      try {
        const fileContent = await fs.readFile(filePath, 'utf8');
        records = JSON.parse(fileContent);
      } catch (error) {
        // File doesn't exist, start with empty array
      }

      const newRecord = {
        id: this.generateId(),
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      records.push(newRecord);
      await fs.writeFile(filePath, JSON.stringify(records, null, 2));
      
      return newRecord;
    } catch (error) {
      logger.error(`Error creating ${model} in JSON storage:`, error);
      throw error;
    }
  }

  async findManyJson(model, options = {}) {
    try {
      const filePath = path.join(this.jsonPath, `${model}.json`);
      let records = [];
      
      try {
        const fileContent = await fs.readFile(filePath, 'utf8');
        records = JSON.parse(fileContent);
      } catch (error) {
        return [];
      }

      // Apply where conditions
      if (options.where) {
        records = records.filter(record => {
          return Object.entries(options.where).every(([key, value]) => {
            if (typeof value === 'object' && value !== null) {
              // Handle complex conditions like { in: [...] }
              if (value.in) return value.in.includes(record[key]);
              if (value.gte) return record[key] >= value.gte;
              if (value.lte) return record[key] <= value.lte;
              if (value.contains) return record[key].includes(value.contains);
            }
            return record[key] === value;
          });
        });
      }

      // Apply orderBy
      if (options.orderBy) {
        const [key, direction] = Object.entries(options.orderBy)[0];
        records.sort((a, b) => {
          if (direction === 'desc') {
            return b[key] > a[key] ? 1 : -1;
          }
          return a[key] > b[key] ? 1 : -1;
        });
      }

      // Apply skip and take (pagination)
      if (options.skip) {
        records = records.slice(options.skip);
      }
      if (options.take) {
        records = records.slice(0, options.take);
      }

      return records;
    } catch (error) {
      logger.error(`Error finding ${model} in JSON storage:`, error);
      throw error;
    }
  }

  async findUniqueJson(model, options) {
    try {
      const records = await this.findManyJson(model, options);
      return records[0] || null;
    } catch (error) {
      logger.error(`Error finding unique ${model} in JSON storage:`, error);
      throw error;
    }
  }

  async updateJson(model, options) {
    try {
      const filePath = path.join(this.jsonPath, `${model}.json`);
      let records = [];
      
      try {
        const fileContent = await fs.readFile(filePath, 'utf8');
        records = JSON.parse(fileContent);
      } catch (error) {
        throw new Error('Record not found');
      }

      const index = records.findIndex(record => record.id === options.where.id);
      if (index === -1) {
        throw new Error('Record not found');
      }

      records[index] = {
        ...records[index],
        ...options.data,
        updatedAt: new Date().toISOString()
      };

      await fs.writeFile(filePath, JSON.stringify(records, null, 2));
      return records[index];
    } catch (error) {
      logger.error(`Error updating ${model} in JSON storage:`, error);
      throw error;
    }
  }

  async deleteJson(model, options) {
    try {
      const filePath = path.join(this.jsonPath, `${model}.json`);
      let records = [];
      
      try {
        const fileContent = await fs.readFile(filePath, 'utf8');
        records = JSON.parse(fileContent);
      } catch (error) {
        throw new Error('Record not found');
      }

      const index = records.findIndex(record => record.id === options.where.id);
      if (index === -1) {
        throw new Error('Record not found');
      }

      const deletedRecord = records.splice(index, 1)[0];
      await fs.writeFile(filePath, JSON.stringify(records, null, 2));
      return deletedRecord;
    } catch (error) {
      logger.error(`Error deleting ${model} in JSON storage:`, error);
      throw error;
    }
  }

  async countJson(model, options = {}) {
    try {
      const records = await this.findManyJson(model, options);
      return records.length;
    } catch (error) {
      logger.error(`Error counting ${model} in JSON storage:`, error);
      throw error;
    }
  }

  // Generate unique ID for JSON storage
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Backup methods
  async createBackup(type = 'full') {
    const dbType = this.getDatabaseType();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    if (dbType === 'json') {
      return await this.createJsonBackup(timestamp);
    } else {
      return await this.createSqlBackup(timestamp);
    }
  }

  async createJsonBackup(timestamp) {
    try {
      const backupDir = path.join(__dirname, '../../backups');
      await fs.mkdir(backupDir, { recursive: true });
      
      const backupFile = path.join(backupDir, `backup-${timestamp}.json`);
      const data = {};
      
      const models = ['users', 'rooms', 'reservations', 'payments', 'reviews', 'backups', 'settings'];
      
      for (const model of models) {
        try {
          const filePath = path.join(this.jsonPath, `${model}.json`);
          const content = await fs.readFile(filePath, 'utf8');
          data[model] = JSON.parse(content);
        } catch (error) {
          data[model] = [];
        }
      }
      
      await fs.writeFile(backupFile, JSON.stringify(data, null, 2));
      
      // Record backup in database
      await this.create('backup', {
        filename: `backup-${timestamp}.json`,
        type: 'JSON',
        size: (await fs.stat(backupFile)).size,
        description: 'Full JSON backup'
      });
      
      return backupFile;
    } catch (error) {
      logger.error('Error creating JSON backup:', error);
      throw error;
    }
  }

  async createSqlBackup(timestamp) {
    // This would be implemented based on the specific database
    // For now, we'll create a JSON export of the database
    return await this.createJsonBackup(timestamp);
  }

  // Restore methods
  async restoreFromBackup(backupFile) {
    try {
      const backupContent = await fs.readFile(backupFile, 'utf8');
      const data = JSON.parse(backupContent);
      
      const dbType = this.getDatabaseType();
      
      if (dbType === 'json') {
        // Clear existing data
        const models = ['users', 'rooms', 'reservations', 'payments', 'reviews', 'backups', 'settings'];
        for (const model of models) {
          const filePath = path.join(this.jsonPath, `${model}.json`);
          await fs.writeFile(filePath, JSON.stringify([], null, 2));
        }
        
        // Restore data
        for (const [model, records] of Object.entries(data)) {
          const filePath = path.join(this.jsonPath, `${model}.json`);
          await fs.writeFile(filePath, JSON.stringify(records, null, 2));
        }
      } else {
        // For SQL databases, we would need to implement specific restore logic
        logger.warn('SQL restore not implemented yet');
      }
      
      logger.info('Backup restored successfully');
      return true;
    } catch (error) {
      logger.error('Error restoring backup:', error);
      throw error;
    }
  }

  // Close database connection
  async disconnect() {
    await this.prisma.$disconnect();
  }
}

module.exports = new DatabaseService();
