import { create } from 'zustand';
import { Notification } from '@/types';

interface NotificationStore {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  clearAllNotifications: () => void;
  success: (title: string, message: string, duration?: number) => void;
  error: (title: string, message: string, duration?: number) => void;
  warning: (title: string, message: string, duration?: number) => void;
  info: (title: string, message: string, duration?: number) => void;
}

const generateId = () => Math.random().toString(36).substr(2, 9);

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],

  addNotification: (notification) => {
    const id = generateId();
    const timestamp = new Date().toISOString();
    const newNotification: Notification = {
      id,
      timestamp,
      duration: 5000, // Default 5 seconds
      ...notification,
    };

    set((state) => ({
      notifications: [...state.notifications, newNotification],
    }));

    // Auto remove notification after duration
    if (newNotification.duration && newNotification.duration > 0) {
      setTimeout(() => {
        get().removeNotification(id);
      }, newNotification.duration);
    }
  },

  removeNotification: (id) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    }));
  },

  clearAllNotifications: () => {
    set({ notifications: [] });
  },

  success: (title, message, duration = 5000) => {
    get().addNotification({
      type: 'success',
      title,
      message,
      duration,
    });
  },

  error: (title, message, duration = 7000) => {
    get().addNotification({
      type: 'error',
      title,
      message,
      duration,
    });
  },

  warning: (title, message, duration = 6000) => {
    get().addNotification({
      type: 'warning',
      title,
      message,
      duration,
    });
  },

  info: (title, message, duration = 5000) => {
    get().addNotification({
      type: 'info',
      title,
      message,
      duration,
    });
  },
}));
