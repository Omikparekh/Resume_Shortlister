const prisma = require('../prisma/client');

const getSettings = async (req, res) => {
  try {
    const { userId } = req.user;
    
    // Fetch settings and basic company info
    const company = await prisma.company.findUnique({
      where: { id: userId },
      select: { hrName: true, companyName: true, emailId: true, companyWebsite: true }
    });
    
    let settings = await prisma.companySettings.findUnique({
      where: { companyId: userId }
    });

    if (!settings) {
      settings = await prisma.companySettings.create({
        data: { companyId: userId }
      });
    }

    res.status(200).json({ profile: company, settings });
  } catch (error) {
    console.error('[settingsController:getSettings]', error);
    res.status(500).json({ error: "Failed to fetch settings" });
  }
};

const updateSettings = async (req, res) => {
  try {
    const { userId } = req.user;
    const { theme, language, emailNotifications, pushNotifications, dataSharing } = req.body;

    const settings = await prisma.companySettings.update({
      where: { companyId: userId },
      data: {
        ...(theme !== undefined && { theme }),
        ...(language !== undefined && { language }),
        ...(emailNotifications !== undefined && { emailNotifications }),
        ...(pushNotifications !== undefined && { pushNotifications }),
        ...(dataSharing !== undefined && { dataSharing }),
      }
    });

    res.status(200).json({ message: "Settings updated successfully", settings });
  } catch (error) {
    console.error('[settingsController:updateSettings]', error);
    res.status(500).json({ error: "Failed to update settings" });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { userId } = req.user;
    const { hrName, companyName, companyWebsite } = req.body;

    const company = await prisma.company.update({
      where: { id: userId },
      data: {
        ...(hrName && { hrName }),
        ...(companyName && { companyName }),
        ...(companyWebsite !== undefined && { companyWebsite })
      },
      select: { hrName: true, companyName: true, emailId: true, companyWebsite: true }
    });

    res.status(200).json({ message: "Profile updated successfully", profile: company });
  } catch (error) {
    console.error('[settingsController:updateProfile]', error);
    res.status(500).json({ error: "Failed to update profile" });
  }
};

const exportData = async (req, res) => {
  try {
    const { userId } = req.user;
    
    const companyData = await prisma.company.findUnique({
      where: { id: userId },
      include: {
        jobs: true,
        candidates: true,
        criteria: true,
        settings: true
      }
    });

    res.status(200).json({ export: companyData });
  } catch (error) {
    console.error('[settingsController:exportData]', error);
    res.status(500).json({ error: "Failed to export data" });
  }
};

const deleteAccount = async (req, res) => {
  try {
    const { userId } = req.user;
    
    // Prisma Cascade delete handles related records automatically
    await prisma.company.delete({
      where: { id: userId }
    });

    res.status(200).json({ message: "Account deleted successfully" });
  } catch (error) {
    console.error('[settingsController:deleteAccount]', error);
    res.status(500).json({ error: "Failed to delete account" });
  }
};

module.exports = {
  getSettings,
  updateSettings,
  updateProfile,
  exportData,
  deleteAccount
};
