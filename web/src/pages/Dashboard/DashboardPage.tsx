import React from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Avatar,
  LinearProgress,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
} from '@mui/material';
import {
  Hotel,
  BookOnline,
  People,
  AttachMoney,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Pending,
  Cancel,
} from '@mui/icons-material';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

import { useAuth } from '@/hooks/useAuth';
import { useNotificationStore } from '@/store/notificationStore';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { success } = useNotificationStore();

  // Mock data - in real app, this would come from API
  const stats = {
    totalRooms: 150,
    availableRooms: 45,
    totalReservations: 1247,
    totalRevenue: 125000,
    occupancyRate: 70,
    monthlyGrowth: 12.5,
  };

  const recentReservations = [
    { id: '1', guest: 'John Doe', room: '101', checkIn: '2024-01-15', status: 'CONFIRMED' },
    { id: '2', guest: 'Jane Smith', room: '205', checkIn: '2024-01-16', status: 'PENDING' },
    { id: '3', guest: 'Bob Johnson', room: '312', checkIn: '2024-01-17', status: 'CHECKED_IN' },
    { id: '4', guest: 'Alice Brown', room: '108', checkIn: '2024-01-18', status: 'CONFIRMED' },
  ];

  const revenueData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Revenue',
        data: [12000, 19000, 15000, 25000, 22000, 30000],
        borderColor: 'rgb(33, 150, 243)',
        backgroundColor: 'rgba(33, 150, 243, 0.1)',
        tension: 0.4,
      },
    ],
  };

  const occupancyData = {
    labels: ['Occupied', 'Available'],
    datasets: [
      {
        data: [stats.occupancyRate, 100 - stats.occupancyRate],
        backgroundColor: ['#4caf50', '#e0e0e0'],
        borderWidth: 0,
      },
    ],
  };

  const roomTypeData = {
    labels: ['Single', 'Double', 'Suite', 'Deluxe', 'Presidential'],
    datasets: [
      {
        label: 'Reservations',
        data: [45, 35, 20, 15, 5],
        backgroundColor: [
          '#2196f3',
          '#4caf50',
          '#ff9800',
          '#9c27b0',
          '#f44336',
        ],
      },
    ],
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return 'success';
      case 'PENDING':
        return 'warning';
      case 'CHECKED_IN':
        return 'info';
      case 'CANCELLED':
        return 'error';
      default:
        return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return <CheckCircle />;
      case 'PENDING':
        return <Pending />;
      case 'CHECKED_IN':
        return <Hotel />;
      case 'CANCELLED':
        return <Cancel />;
      default:
        return <Pending />;
    }
  };

  return (
    <Box>
      {/* Welcome Section */}
      <Box mb={4}>
        <Typography variant="h4" component="h1" gutterBottom>
          Welcome back, {user?.firstName}!
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Here's what's happening at your hotel today.
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Total Rooms
                  </Typography>
                  <Typography variant="h4" component="div">
                    {stats.totalRooms}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
                  <Hotel />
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
                    Available Rooms
                  </Typography>
                  <Typography variant="h4" component="div">
                    {stats.availableRooms}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <CheckCircle />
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
                    Total Reservations
                  </Typography>
                  <Typography variant="h4" component="div">
                    {stats.totalReservations}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'info.main' }}>
                  <BookOnline />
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
                    Total Revenue
                  </Typography>
                  <Typography variant="h4" component="div">
                    ${stats.totalRevenue.toLocaleString()}
                  </Typography>
                  <Box display="flex" alignItems="center" mt={1}>
                    <TrendingUp color="success" fontSize="small" />
                    <Typography variant="body2" color="success.main" ml={0.5}>
                      +{stats.monthlyGrowth}%
                    </Typography>
                  </Box>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main' }}>
                  <AttachMoney />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts Row */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Revenue Trend
              </Typography>
              <Box height={300}>
                <Line data={revenueData} options={{ responsive: true, maintainAspectRatio: false }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Occupancy Rate
              </Typography>
              <Box height={300} display="flex" alignItems="center" justifyContent="center">
                <Box textAlign="center">
                  <Doughnut data={occupancyData} options={{ responsive: true, maintainAspectRatio: false }} />
                  <Typography variant="h4" color="primary" mt={2}>
                    {stats.occupancyRate}%
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Current Occupancy
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Bottom Row */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Room Type Distribution
              </Typography>
              <Box height={300}>
                <Bar data={roomTypeData} options={{ responsive: true, maintainAspectRatio: false }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Reservations
              </Typography>
              <List>
                {recentReservations.map((reservation, index) => (
                  <React.Fragment key={reservation.id}>
                    <ListItem>
                      <ListItemAvatar>
                        <Avatar sx={{ bgcolor: 'grey.100' }}>
                          {getStatusIcon(reservation.status)}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={`${reservation.guest} - Room ${reservation.room}`}
                        secondary={`Check-in: ${reservation.checkIn}`}
                      />
                      <Chip
                        label={reservation.status}
                        color={getStatusColor(reservation.status) as any}
                        size="small"
                      />
                    </ListItem>
                    {index < recentReservations.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default DashboardPage;
