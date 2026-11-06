export interface UserNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  bookingId: string | null;
  isRead: boolean;
  createdAt: string | null;
}

export interface NotificationList {
  unreadCount: number;
  notifications: UserNotification[];
}
