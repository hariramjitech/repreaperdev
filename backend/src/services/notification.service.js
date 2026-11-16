const { NotificationModel } = require('../models/notification.model');

/**
 * Creates and delivers an in-app notification.
 */
async function sendNotification({
  userId,
  type,
  title,
  message,
  link = null,
  metadata = {},
}) {
  const notification = await NotificationModel.create({
    userId,
    type,
    title,
    message,
    link,
    metadata,
  });

  return notification;
}

/**
 * Retrieves notifications for an athlete with unread count badge.
 */
async function getNotifications(userId, query = {}) {
  const { page = 1, limit = 20, unreadOnly = false } = query;
  const skip = (Math.max(1, Number(page)) - 1) * Math.max(1, Number(limit));
  const take = Math.min(50, Math.max(1, Number(limit)));

  const filter = { userId };
  if (unreadOnly === 'true' || unreadOnly === true) {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    NotificationModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(take)
      .lean(),
    NotificationModel.countDocuments(filter),
    NotificationModel.countDocuments({ userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
      hasMore: skip + notifications.length < total,
    },
  };
}

/**
 * Marks a single notification as read.
 */
async function markAsRead(notificationId, userId) {
  await NotificationModel.updateOne(
    { _id: notificationId, userId },
    { isRead: true }
  );

  return { success: true };
}

/**
 * Marks all notifications as read for an athlete.
 */
async function markAllAsRead(userId) {
  await NotificationModel.updateMany({ userId, isRead: false }, { isRead: true });
  return { success: true };
}

module.exports = {
  sendNotification,
  getNotifications,
  markAsRead,
  markAllAsRead,
};
