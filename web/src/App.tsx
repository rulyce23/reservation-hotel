import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';

// Store
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';

// Components
import Layout from '@/components/Layout/Layout';
import LoadingSpinner from '@/components/Common/LoadingSpinner';
import NotificationContainer from '@/components/Common/NotificationContainer';

// Pages
import LoginPage from '@/pages/Auth/LoginPage';
import RegisterPage from '@/pages/Auth/RegisterPage';
import DashboardPage from '@/pages/Dashboard/DashboardPage';
import RoomsPage from '@/pages/Rooms/RoomsPage';
import RoomDetailsPage from '@/pages/Rooms/RoomDetailsPage';
import ReservationsPage from '@/pages/Reservations/ReservationsPage';
import ReservationDetailsPage from '@/pages/Reservations/ReservationDetailsPage';
import UsersPage from '@/pages/Users/UsersPage';
import ReportsPage from '@/pages/Reports/ReportsPage';
import BackupPage from '@/pages/Backup/BackupPage';
import ProfilePage from '@/pages/Profile/ProfilePage';
import NotFoundPage from '@/pages/NotFound/NotFoundPage';

// Hooks
import { useAuth } from '@/hooks/useAuth';

// Utils
import { theme } from '@/utils/theme';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// Protected Route Component
interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRoles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requiredRoles }) => {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRoles && !requiredRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Public Route Component (redirect if authenticated)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

const App: React.FC = () => {
  const { isAuthenticated, isLoading, refreshUser } = useAuthStore();
  const { notifications } = useNotificationStore();

  // Initialize auth state on app load
  useEffect(() => {
    const initializeAuth = async () => {
      if (isAuthenticated) {
        try {
          await refreshUser();
        } catch (error) {
          console.warn('Failed to refresh user:', error);
        }
      }
    };

    initializeAuth();
  }, [isAuthenticated, refreshUser]);

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          <CssBaseline />
          <Router>
            <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
              <Routes>
                {/* Public Routes */}
                <Route
                  path="/login"
                  element={
                    <PublicRoute>
                      <LoginPage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <PublicRoute>
                      <RegisterPage />
                    </PublicRoute>
                  }
                />

                {/* Protected Routes */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <Layout />
                    </ProtectedRoute>
                  }
                >
                  {/* Dashboard */}
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardPage />} />

                  {/* Rooms */}
                  <Route path="rooms" element={<RoomsPage />} />
                  <Route path="rooms/:id" element={<RoomDetailsPage />} />

                  {/* Reservations */}
                  <Route path="reservations" element={<ReservationsPage />} />
                  <Route path="reservations/:id" element={<ReservationDetailsPage />} />

                  {/* Users (Admin/Manager only) */}
                  <Route
                    path="users"
                    element={
                      <ProtectedRoute requiredRoles={['ADMIN', 'MANAGER']}>
                        <UsersPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Reports (Staff only) */}
                  <Route
                    path="reports"
                    element={
                      <ProtectedRoute requiredRoles={['ADMIN', 'MANAGER', 'RECEPTIONIST']}>
                        <ReportsPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Backup (Admin only) */}
                  <Route
                    path="backup"
                    element={
                      <ProtectedRoute requiredRoles={['ADMIN']}>
                        <BackupPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Profile */}
                  <Route path="profile" element={<ProfilePage />} />
                </Route>

                {/* 404 Page */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>

              {/* Notification Container */}
              <NotificationContainer notifications={notifications} />
            </Box>
          </Router>
        </LocalizationProvider>
      </ThemeProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
};

export default App;
