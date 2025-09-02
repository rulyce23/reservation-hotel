import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Avatar,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TablePagination,
  InputAdornment,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from '@mui/material';
import {
  Add,
  Search,
  FilterList,
  Edit,
  Delete,
  Visibility,
  Hotel,
  Wifi,
  AcUnit,
  LocalParking,
  Restaurant,
  Pool,
  FitnessCenter,
} from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { Dayjs } from 'dayjs';

import { Room, RoomType, RoomFilters } from '@/types';
import { useNotificationStore } from '@/store/notificationStore';
import roomService from '@/services/roomService';

const roomTypes: RoomType[] = ['SINGLE', 'DOUBLE', 'TWIN', 'SUITE', 'DELUXE', 'PRESIDENTIAL'];

const amenitiesIcons: Record<string, React.ReactNode> = {
  'WiFi': <Wifi />,
  'Air Conditioning': <AcUnit />,
  'Parking': <LocalParking />,
  'Restaurant': <Restaurant />,
  'Pool': <Pool />,
  'Fitness Center': <FitnessCenter />,
};

const RoomsPage: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);
  const [filters, setFilters] = useState<RoomFilters>({
    page: 1,
    limit: 10,
    sortBy: 'roomNumber',
    sortOrder: 'asc',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const { success, error } = useNotificationStore();

  useEffect(() => {
    loadRooms();
  }, [filters, page, rowsPerPage]);

  const loadRooms = async () => {
    try {
      setLoading(true);
      const response = await roomService.getRooms({
        ...filters,
        page: page + 1,
        limit: rowsPerPage,
      });
      
      setRooms(response.data);
      setTotalCount(response.pagination.totalItems);
    } catch (err: any) {
      error('Error', 'Failed to load rooms');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim()) {
      // Implement search functionality
      const filteredRooms = rooms.filter(room =>
        room.roomNumber.toLowerCase().includes(query.toLowerCase()) ||
        room.roomType.toLowerCase().includes(query.toLowerCase()) ||
        room.description?.toLowerCase().includes(query.toLowerCase())
      );
      setRooms(filteredRooms);
    } else {
      loadRooms();
    }
  };

  const handleFilterChange = (key: keyof RoomFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
    setPage(0);
  };

  const handlePageChange = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleViewDetails = (room: Room) => {
    setSelectedRoom(room);
    setDetailsOpen(true);
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (window.confirm('Are you sure you want to delete this room?')) {
      try {
        await roomService.deleteRoom(roomId);
        success('Success', 'Room deleted successfully');
        loadRooms();
      } catch (err: any) {
        error('Error', 'Failed to delete room');
      }
    }
  };

  const getStatusColor = (isAvailable: boolean) => {
    return isAvailable ? 'success' : 'error';
  };

  const getRoomTypeColor = (type: RoomType) => {
    const colors: Record<RoomType, string> = {
      SINGLE: 'default',
      DOUBLE: 'primary',
      TWIN: 'secondary',
      SUITE: 'success',
      DELUXE: 'warning',
      PRESIDENTIAL: 'error',
    };
    return colors[type] || 'default';
  };

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          Rooms Management
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => {/* Navigate to add room */}}
        >
          Add Room
        </Button>
      </Box>

      {/* Search and Filters */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                placeholder="Search rooms..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Box display="flex" gap={2}>
                <Button
                  variant="outlined"
                  startIcon={<FilterList />}
                  onClick={() => setShowFilters(!showFilters)}
                >
                  Filters
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setFilters({
                      page: 1,
                      limit: 10,
                      sortBy: 'roomNumber',
                      sortOrder: 'asc',
                    });
                    setSearchQuery('');
                  }}
                >
                  Clear
                </Button>
              </Box>
            </Grid>
          </Grid>

          {/* Advanced Filters */}
          {showFilters && (
            <Box mt={3}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth>
                    <InputLabel>Room Type</InputLabel>
                    <Select
                      value={filters.roomType || ''}
                      onChange={(e) => handleFilterChange('roomType', e.target.value || undefined)}
                      label="Room Type"
                    >
                      <MenuItem value="">All Types</MenuItem>
                      {roomTypes.map((type) => (
                        <MenuItem key={type} value={type}>
                          {type}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <FormControl fullWidth>
                    <InputLabel>Floor</InputLabel>
                    <Select
                      value={filters.floor || ''}
                      onChange={(e) => handleFilterChange('floor', e.target.value || undefined)}
                      label="Floor"
                    >
                      <MenuItem value="">All Floors</MenuItem>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((floor) => (
                        <MenuItem key={floor} value={floor}>
                          Floor {floor}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    label="Min Price"
                    type="number"
                    value={filters.minPrice || ''}
                    onChange={(e) => handleFilterChange('minPrice', e.target.value ? parseFloat(e.target.value) : undefined)}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <TextField
                    fullWidth
                    label="Max Price"
                    type="number"
                    value={filters.maxPrice || ''}
                    onChange={(e) => handleFilterChange('maxPrice', e.target.value ? parseFloat(e.target.value) : undefined)}
                  />
                </Grid>
              </Grid>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Rooms Table */}
      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Room</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Floor</TableCell>
                <TableCell>Capacity</TableCell>
                <TableCell>Price</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Amenities</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rooms.map((room) => (
                <TableRow key={room.id} hover>
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Avatar sx={{ bgcolor: 'primary.main' }}>
                        <Hotel />
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2" fontWeight="bold">
                          Room {room.roomNumber}
                        </Typography>
                        {room.description && (
                          <Typography variant="caption" color="text.secondary">
                            {room.description}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={room.roomType}
                      color={getRoomTypeColor(room.roomType) as any}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>Floor {room.floor}</TableCell>
                  <TableCell>{room.capacity} guests</TableCell>
                  <TableCell>${room.price}/night</TableCell>
                  <TableCell>
                    <Chip
                      label={room.isAvailable ? 'Available' : 'Occupied'}
                      color={getStatusColor(room.isAvailable) as any}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Box display="flex" gap={0.5} flexWrap="wrap">
                      {room.amenities.slice(0, 3).map((amenity) => (
                        <Tooltip key={amenity} title={amenity}>
                          <Chip
                            icon={amenitiesIcons[amenity] || <Hotel />}
                            label={amenity}
                            size="small"
                            variant="outlined"
                          />
                        </Tooltip>
                      ))}
                      {room.amenities.length > 3 && (
                        <Chip
                          label={`+${room.amenities.length - 3}`}
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box display="flex" gap={1}>
                      <Tooltip title="View Details">
                        <IconButton
                          size="small"
                          onClick={() => handleViewDetails(room)}
                        >
                          <Visibility />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          onClick={() => {/* Navigate to edit room */}}
                        >
                          <Edit />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          onClick={() => handleDeleteRoom(room.id)}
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
          rowsPerPageOptions={[5, 10, 25, 50, 100]}
          component="div"
          count={totalCount}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleRowsPerPageChange}
        />
      </Card>

      {/* Room Details Dialog */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Room {selectedRoom?.roomNumber} Details
        </DialogTitle>
        <DialogContent>
          {selectedRoom && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>
                  Basic Information
                </Typography>
                <Box mb={2}>
                  <Typography variant="body2" color="text.secondary">
                    Room Number
                  </Typography>
                  <Typography variant="body1">
                    {selectedRoom.roomNumber}
                  </Typography>
                </Box>
                <Box mb={2}>
                  <Typography variant="body2" color="text.secondary">
                    Type
                  </Typography>
                  <Chip
                    label={selectedRoom.roomType}
                    color={getRoomTypeColor(selectedRoom.roomType) as any}
                  />
                </Box>
                <Box mb={2}>
                  <Typography variant="body2" color="text.secondary">
                    Floor
                  </Typography>
                  <Typography variant="body1">
                    Floor {selectedRoom.floor}
                  </Typography>
                </Box>
                <Box mb={2}>
                  <Typography variant="body2" color="text.secondary">
                    Capacity
                  </Typography>
                  <Typography variant="body1">
                    {selectedRoom.capacity} guests
                  </Typography>
                </Box>
                <Box mb={2}>
                  <Typography variant="body2" color="text.secondary">
                    Price
                  </Typography>
                  <Typography variant="body1">
                    ${selectedRoom.price} per night
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>
                  Amenities
                </Typography>
                <Box display="flex" flexWrap="wrap" gap={1}>
                  {selectedRoom.amenities.map((amenity) => (
                    <Chip
                      key={amenity}
                      icon={amenitiesIcons[amenity] || <Hotel />}
                      label={amenity}
                      variant="outlined"
                    />
                  ))}
                </Box>
                {selectedRoom.description && (
                  <>
                    <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                      Description
                    </Typography>
                    <Typography variant="body1">
                      {selectedRoom.description}
                    </Typography>
                  </>
                )}
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RoomsPage;
