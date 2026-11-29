const { NotificationModel } = require('../models/notification.model');
const { parsePagination } = require('../utils/pagination');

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
  const { unreadOnly = false } = query;
  const { page: normalizedPage, limit: take, skip } = parsePagination(query, {
    defaultLimit: 20,
    maxLimit: 50,
  });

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
      page: normalizedPage,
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
