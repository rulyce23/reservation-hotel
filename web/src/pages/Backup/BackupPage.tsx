import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  LinearProgress,
  Tooltip,
  TablePagination,
} from '@mui/material';
import {
  Backup,
  Download,
  Delete,
  Refresh,
  CloudDownload,
  Storage,
  Description,
  GetApp,
  Warning,
  CheckCircle,
  Error,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { Dayjs } from 'dayjs';

import { Backup as BackupType, BackupType as BackupTypeEnum } from '@/types';
import { useNotificationStore } from '@/store/notificationStore';
import api from '@/services/api';

const BackupPage: React.FC = () => {
  const [backups, setBackups] = useState<BackupType[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<BackupType | null>(null);
  const [backupType, setBackupType] = useState<BackupTypeEnum>('FULL');
  const [backupDescription, setBackupDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const { success, error, warning } = useNotificationStore();

  useEffect(() => {
    loadBackups();
  }, [page, rowsPerPage]);

  const loadBackups = async () => {
    try {
      setLoading(true);
      const response = await api.getPaginated('/backup/list', {
        params: {
          page: page + 1,
          limit: rowsPerPage,
        },
      });
      
      setBackups(response.data);
      setTotalCount(response.pagination.totalItems);
    } catch (err: any) {
      error('Error', 'Failed to load backups');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    try {
      setCreating(true);
      let endpoint = '';
      
      switch (backupType) {
        case 'SQL':
          endpoint = '/backup/sql';
          break;
        case 'EXCEL':
          endpoint = '/backup/excel';
          break;
        case 'JSON':
          endpoint = '/backup/json';
          break;
        default:
          endpoint = '/backup/sql';
      }

      await api.post(endpoint, {
        description: backupDescription,
      });

      success('Success', `${backupType} backup created successfully`);
      setCreateDialogOpen(false);
      setBackupDescription('');
      loadBackups();
    } catch (err: any) {
      error('Error', 'Failed to create backup');
    } finally {
      setCreating(false);
    }
  };

  const handleDownloadBackup = async (backup: BackupType) => {
    try {
      await api.download(`/backup/download/${backup.filename}`, backup.filename);
      success('Success', 'Backup downloaded successfully');
    } catch (err: any) {
      error('Error', 'Failed to download backup');
    }
  };

  const handleDeleteBackup = async (backup: BackupType) => {
    if (window.confirm(`Are you sure you want to delete backup "${backup.filename}"?`)) {
      try {
        await api.delete(`/backup/${backup.filename}`);
        success('Success', 'Backup deleted successfully');
        loadBackups();
      } catch (err: any) {
        error('Error', 'Failed to delete backup');
      }
    }
  };

  const handleRestoreBackup = async () => {
    if (!selectedBackup) return;

    if (window.confirm(
      `Are you sure you want to restore from backup "${selectedBackup.filename}"? This will replace all current data.`
    )) {
      try {
        await api.post('/backup/restore', {
          filename: selectedBackup.filename,
          confirm: true,
        });
        success('Success', 'Database restored successfully');
        setRestoreDialogOpen(false);
        setSelectedBackup(null);
      } catch (err: any) {
        error('Error', 'Failed to restore backup');
      }
    }
  };

  const handlePageChange = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const getBackupTypeColor = (type: BackupTypeEnum) => {
    const colors: Record<BackupTypeEnum, string> = {
      SQL: 'primary',
      EXCEL: 'success',
      JSON: 'warning',
      FULL: 'secondary',
    };
    return colors[type] || 'default';
  };

  const getBackupTypeIcon = (type: BackupTypeEnum) => {
    const icons: Record<BackupTypeEnum, React.ReactNode> = {
      SQL: <Storage />,
      EXCEL: <Description />,
      JSON: <Description />,
      FULL: <Backup />,
    };
    return icons[type] || <Backup />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          Backup Management
        </Typography>
        <Box display="flex" gap={2}>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={loadBackups}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<Backup />}
            onClick={() => setCreateDialogOpen(true)}
          >
            Create Backup
          </Button>
        </Box>
      </Box>

      {/* Warning Alert */}
      <Alert severity="warning" sx={{ mb: 3 }}>
        <Typography variant="body2">
          <strong>Important:</strong> Regular backups are essential for data protection. 
          We recommend creating backups before making significant changes to the system.
        </Typography>
      </Alert>

      {/* Backup Statistics */}
      <Grid container spacing={3} mb={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Total Backups
                  </Typography>
                  <Typography variant="h4" component="div">
                    {totalCount}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
                  <Backup />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    SQL Backups
                  </Typography>
                  <Typography variant="h4" component="div">
                    {backups.filter(b => b.type === 'SQL').length}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'info.main' }}>
                  <Storage />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Excel Backups
                  </Typography>
                  <Typography variant="h4" component="div">
                    {backups.filter(b => b.type === 'EXCEL').length}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <Description />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Total Size
                  </Typography>
                  <Typography variant="h4" component="div">
                    {formatFileSize(backups.reduce((sum, b) => sum + b.size, 0))}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main' }}>
                  <CloudDownload />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Backups Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Filename</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Size</TableCell>
                <TableCell>Description</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {backups.map((backup) => (
                <TableRow key={backup.id} hover>
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Avatar sx={{ bgcolor: 'grey.100' }}>
                        {getBackupTypeIcon(backup.type)}
                      </Avatar>
                      <Typography variant="subtitle2" fontWeight="bold">
                        {backup.filename}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={backup.type}
                      color={getBackupTypeColor(backup.type) as any}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{formatFileSize(backup.size)}</TableCell>
                  <TableCell>
                    {backup.description || 'No description'}
                  </TableCell>
                  <TableCell>
                    {dayjs(backup.createdAt).format('MMM DD, YYYY HH:mm')}
                  </TableCell>
                  <TableCell>
                    <Box display="flex" gap={1}>
                      <Tooltip title="Download">
                        <IconButton
                          size="small"
                          onClick={() => handleDownloadBackup(backup)}
                        >
                          <Download />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Restore">
                        <IconButton
                          size="small"
                          onClick={() => {
                            setSelectedBackup(backup);
                            setRestoreDialogOpen(true);
                          }}
                          color="warning"
                        >
                          <GetApp />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteBackup(backup)}
                          color="error"
                        >
                          <Delete />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        
        <TablePagination
          rowsPerPageOptions={[5, 10, 25, 50]}
          component="div"
          count={totalCount}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
        />
      </Card>

      {/* Create Backup Dialog */}
      <Dialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Create New Backup</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Backup Type</InputLabel>
              <Select
                value={backupType}
                onChange={(e) => setBackupType(e.target.value as BackupTypeEnum)}
                label="Backup Type"
              >
                <MenuItem value="SQL">SQL Database</MenuItem>
                <MenuItem value="EXCEL">Excel Export</MenuItem>
                <MenuItem value="JSON">JSON Export</MenuItem>
                <MenuItem value="FULL">Full Backup</MenuItem>
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="Description (Optional)"
              multiline
              rows={3}
              value={backupDescription}
              onChange={(e) => setBackupDescription(e.target.value)}
              placeholder="Enter a description for this backup..."
            />

            {creating && (
              <Box sx={{ mt: 2 }}>
                <LinearProgress />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Creating backup...
                </Typography>
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleCreateBackup}
            variant="contained"
            disabled={creating}
          >
            Create Backup
          </Button>
        </DialogActions>
      </Dialog>

      {/* Restore Backup Dialog */}
      <Dialog
        open={restoreDialogOpen}
        onClose={() => setRestoreDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Restore from Backup</DialogTitle>
        <DialogContent>
          {selectedBackup && (
            <Box sx={{ pt: 2 }}>
              <Alert severity="error" sx={{ mb: 3 }}>
                <Typography variant="body2">
                  <strong>Warning:</strong> This action will replace all current data with the backup data. 
                  This cannot be undone. Make sure you have a recent backup before proceeding.
                </Typography>
              </Alert>

              <Box display="flex" alignItems="center" gap={2} mb={2}>
                <Avatar sx={{ bgcolor: 'grey.100' }}>
                  {getBackupTypeIcon(selectedBackup.type)}
                </Avatar>
                <Box>
                  <Typography variant="subtitle1" fontWeight="bold">
                    {selectedBackup.filename}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedBackup.type} • {formatFileSize(selectedBackup.size)} • {dayjs(selectedBackup.createdAt).format('MMM DD, YYYY HH:mm')}
                  </Typography>
                </Box>
              </Box>

              {selectedBackup.description && (
                <Typography variant="body2" color="text.secondary">
                  {selectedBackup.description}
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRestoreDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleRestoreBackup}
            variant="contained"
            color="error"
          >
            Restore Backup
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BackupPage;
