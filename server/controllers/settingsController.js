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

    const applications = await prisma.application.findMany({
      where: { companyId: userId },
      include: {
        candidate: { select: { candidateName: true, gmailId: true, phoneNo: true, githubUsername: true } },
        job: { select: { jobTitle: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Build CSV rows
    const headers = [
      'Candidate', 'Email', 'Phone', 'GitHub',
      'Role', 'Phase', 'AI Score', 'Apt Score',
      'Infractions', 'Penalty', 'Why Matched', 'Applied On'
    ];

    const escape = (val) => {
      const str = String(val ?? '');
      return str.includes(',') || str.includes('"') || str.includes('\n')
        ? `"${str.replace(/"/g, '""')}"`
        : str;
    };

    const rows = applications.map(app => [
      escape(app.candidate?.candidateName),
      escape(app.candidate?.gmailId),
      escape(app.candidate?.phoneNo),
      escape(app.candidate?.githubUsername),
      escape(app.job?.jobTitle),
      escape(app.currentPhase),
      escape(app.aiScore ?? ''),
      escape(app.aptScore ?? ''),
      escape(app.infractionCount ?? 0),
      escape(app.penaltyTriggered ? 'Yes' : 'No'),
      escape(app.whyMatched ?? ''),
      escape(new Date(app.createdAt).toLocaleDateString('en-IN')),
    ].join(','));

    const csv = [headers.join(','), ...rows].join('\n');
    const filename = `candidates_export_${new Date().toISOString().slice(0,10)}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csv);
  } catch (error) {
    console.error('[settingsController:exportData]', error);
    res.status(500).json({ error: 'Failed to export data' });
  }
};

const deleteAccount = async (req, res) => {
  try {
    const { userId } = req.user;
    
    // Prisma deleteMany does not support relation traversal, so we fetch application IDs first
    const apps = await prisma.application.findMany({
      where: { companyId: userId },
      select: { id: true }
    });
    const appIds = apps.map(a => a.id);

    // Manually delete related records in correct order to prevent foreign key constraint failures
    await prisma.$transaction([
      prisma.interview.deleteMany({ where: { applicationId: { in: appIds } } }),
      prisma.application.deleteMany({ where: { companyId: userId } }),
      prisma.jobCampaign.deleteMany({ where: { companyId: userId } }),
      prisma.criteria.deleteMany({ where: { companyId: userId } }),
      prisma.notification.deleteMany({ where: { companyId: userId } }),
      prisma.companySettings.deleteMany({ where: { companyId: userId } }),
      prisma.company.delete({ where: { id: userId } })
    ]);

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
