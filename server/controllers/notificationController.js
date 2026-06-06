const prisma = require('../prisma/client');

const getNotifications = async (req, res) => {
  try {
    const { userId } = req.user;
    const notifications = await prisma.notification.findMany({
      where: { companyId: userId },
      orderBy: { createdAt: 'desc' }
    });
    
    // Auto-create a welcome notification if none exist
    if (notifications.length === 0) {
      const welcome = await prisma.notification.create({
        data: {
          companyId: userId,
          title: "Welcome to ResumeShortlister",
          message: "Your HR dashboard is ready. Setup your criteria to begin.",
          type: "SYSTEM",
          priority: "HIGH"
        }
      });
      return res.status(200).json({ notifications: [welcome] });
    }

    res.status(200).json({ notifications });
  } catch (error) {
    console.error('[notificationController:getNotifications]', error);
    res.status(500).json({ error: "Failed to fetch notifications" });
  }
};

const markAsRead = async (req, res) => {
  try {
    const { userId } = req.user;
    const { id } = req.params; // If id is 'all', mark all as read

    if (id === 'all') {
      await prisma.notification.updateMany({
        where: { companyId: userId, isRead: false },
        data: { isRead: true }
      });
    } else {
      await prisma.notification.update({
        where: { id, companyId: userId },
        data: { isRead: true }
      });
    }

    res.status(200).json({ message: "Notifications marked as read" });
  } catch (error) {
    console.error('[notificationController:markAsRead]', error);
    res.status(500).json({ error: "Failed to mark notifications as read" });
  }
};

const deleteNotification = async (req, res) => {
  try {
    const { userId } = req.user;
    const { id } = req.params;

    if (id === 'all') {
      await prisma.notification.deleteMany({
        where: { companyId: userId }
      });
    } else {
      await prisma.notification.delete({
        where: { id, companyId: userId }
      });
    }

    res.status(200).json({ message: "Notifications deleted" });
  } catch (error) {
    console.error('[notificationController:deleteNotification]', error);
    res.status(500).json({ error: "Failed to delete notifications" });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  deleteNotification
};
