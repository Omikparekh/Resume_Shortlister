const prisma = require('../prisma/client');

const isJobActive = (job) => {
  if (!job) return false;
  if (job.status !== 'PUBLISHED') return false;
  if (job.archived) return false;
  if (job.disabled) return false;
  if (job.manualClose) return false;
  if (job.expiryDate && new Date(job.expiryDate) < new Date()) return false;
  if (job.isValid === false) return false; // Legacy fallback
  return true;
};

const evaluateCampaignValidity = async (req, res, next) => {
  try {
    const companySlug = req?.params?.companySlug || req?.body?.companySlug;
    if (!companySlug) {
      return res.status(400).json({ error: "Missing campaign token" });
    }

    const job = await prisma.jobCampaign.findUnique({
      where: { companySlug }
    });

    if (!isJobActive(job)) {
      console.warn(`[TERMINATION EVENT] Blocked access to dead campaign: ${companySlug}`);
      return res.status(410).json({ error: "Recruitment Line Terminated - Campaign Dead" });
    }

    // Attach resolved job and tenant to request session for further use
    req.tenantSession = {
      verifiedTenantId: job.companyId,
      activeTargetJob: job.id
    };

    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Validity Verification Failed", details: error.message, stack: error.stack });
  }
};

module.exports = { evaluateCampaignValidity, isJobActive };
