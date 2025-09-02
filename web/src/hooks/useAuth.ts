import { useAuthStore } from '@/store/authStore';

export const useAuth = () => {
  const {
    user,
    token,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    refreshUser,
    setUser,
    setToken,
    setLoading,
    isAdmin,
    isStaff,
    isGuest,
    hasRole,
    hasAnyRole,
  } = useAuthStore();

  return {
    user,
    token,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    refreshUser,
    setUser,
    setToken,
    setLoading,
    isAdmin,
    isStaff,
    isGuest,
    hasRole,
    hasAnyRole,
  };
};
